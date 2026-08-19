import { InvoiceItem } from '../domain/invoice-item';
import {
  MatiasLine,
  MatiasLegalMonetaryTotals,
  MatiasTaxTotal,
} from './matias.types';

/**
 * Cálculo de montos para Matias — **función pura** (M4, «pure»).
 *
 * Decisión guiada (auditoría 2026-07-28): a diferencia de Factus, Matias exige
 * los montos ya calculados. Esta responsabilidad vive **solo** en el adaptador
 * Matias (no en el núcleo ni en Factus): deriva por composición, desde
 * `quantity × price × (1 − discount) × rate`, las líneas con sus impuestos y los
 * totales monetarios legales. Referencialmente transparente: misma entrada →
 * mismos montos. El redondeo a 2 decimales se aplica por línea/impuesto (criterio
 * DIAN) y luego se suma, para que la suma cuadre con las líneas.
 */

/** «pure» — redondeo bancario simple a 2 decimales. */
export const round2 = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

/** «pure» — base de una línea antes de impuestos (con descuento aplicado). */
export const lineExtension = (item: InvoiceItem): number => {
  const gross = (item.quantity ?? 0) * (item.price ?? 0);
  const discount = gross * ((item.discountRate ?? 0) / 100);
  return round2(gross - discount);
};

/**
 * «pure» — impuestos de una línea. Cada impuesto de dominio (code, rate) se
 * traduce a `MatiasTaxTotal` con base = extensión de la línea y monto derivado.
 * `taxId` mapea el código de impuesto de dominio al `tax_id` numérico de Matias
 * (passthrough con default; ver sección de mapeo).
 */
export const lineTaxTotals = (
  item: InvoiceItem,
  taxId: (code: string) => string,
): MatiasTaxTotal[] => {
  const base = lineExtension(item);
  return item.taxes.map((tax) => {
    const percent = Number(tax.rate) || 0;
    return {
      tax_id: taxId(tax.code),
      tax_amount: round2((base * percent) / 100),
      taxable_amount: base,
      percent,
    };
  });
};

/** «pure» — suma los impuestos de todas las líneas agrupando por (tax_id, percent). */
export const aggregateTaxTotals = (lines: MatiasLine[]): MatiasTaxTotal[] => {
  const groups = new Map<string, MatiasTaxTotal>();
  for (const line of lines) {
    for (const tax of line.tax_totals) {
      const key = `${tax.tax_id}|${tax.percent}`;
      const acc = groups.get(key);
      if (acc) {
        acc.tax_amount = round2(acc.tax_amount + tax.tax_amount);
        acc.taxable_amount = round2(acc.taxable_amount + tax.taxable_amount);
      } else {
        groups.set(key, { ...tax });
      }
    }
  }
  return Array.from(groups.values());
};

/** «pure» — totales monetarios legales derivados de las líneas ya construidas. */
export const legalMonetaryTotals = (
  lines: MatiasLine[],
): MatiasLegalMonetaryTotals => {
  let lineExtensionTotal = 0;
  let taxTotal = 0;
  for (const line of lines) {
    lineExtensionTotal += Number(line.line_extension_amount);
    for (const tax of line.tax_totals) {
      taxTotal += tax.tax_amount;
    }
  }
  lineExtensionTotal = round2(lineExtensionTotal);
  taxTotal = round2(taxTotal);
  const taxInclusive = round2(lineExtensionTotal + taxTotal);
  return {
    line_extension_amount: lineExtensionTotal.toFixed(2),
    tax_exclusive_amount: lineExtensionTotal.toFixed(2),
    tax_inclusive_amount: taxInclusive.toFixed(2),
    payable_amount: taxInclusive,
  };
};
