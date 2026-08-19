import { Customer } from '../domain/customer';
import { InvoiceItem } from '../domain/invoice-item';
import { PaymentDetail } from '../domain/payment-detail';
import { MatiasProviderDefaults } from './matias.defaults';
import { lineExtension, lineTaxTotals } from './matias-totals';
import { MatiasCustomer, MatiasLine, MatiasPayment } from './matias.types';

/**
 * Secciones puras de la traducción dominio → Matias (UBL 2.1).
 *
 * «module» «pure» (M4) — sub-funciones referencialmente transparentes,
 * reutilizadas por el builder de factura y el de nota crédito (cliente, líneas y
 * pagos comparten forma en ambos documentos; el mapeo vive una sola vez —
 * Criterio 3.1, modularidad).
 *
 * Decisión guiada (auditoría 2026-07-28): **passthrough + defaults de sandbox**.
 * Los IDs numéricos de Matias (identity_document_id, city_id, tax_id, unidades,
 * medios de pago) no coinciden 1:1 con los códigos DIAN del modelo canónico; se
 * usan los valores del request cuando son numéricos-compatibles y, si faltan,
 * los defaults configurables. El mapeo fino código-a-código se difiere (ver
 * README de la corrida y `5-refactorizacion.md`).
 */

/** «pure» — persona jurídica ("1") → 1, natural ("2"/otros) → 2 (default 2). */
const organizationType = (customer: Customer, fallback: number): number => {
  if (customer.legalOrganizationCode === '1') return 1;
  if (customer.legalOrganizationCode === '2') return 2;
  return fallback;
};

/** «pure» — Customer de dominio → cliente Matias (passthrough + defaults). */
export const buildCustomer = (
  customer: Customer,
  d: MatiasProviderDefaults,
): MatiasCustomer => ({
  country_id:
    customer.countryCode && /^\d+$/.test(customer.countryCode)
      ? customer.countryCode
      : d.countryId,
  city_id:
    customer.municipalityCode && /^\d+$/.test(customer.municipalityCode)
      ? customer.municipalityCode
      : d.cityId,
  identity_document_id: d.identityDocumentId,
  type_organization_id: organizationType(customer, d.typeOrganizationId),
  tax_regime_id: d.taxRegimeId,
  tax_level_id: d.taxLevelId,
  company_name: customer.company ?? customer.names ?? customer.tradeName ?? '',
  dni: customer.identification,
  mobile: customer.phone,
  email: customer.email,
  address: customer.address,
  postal_code: d.postalCode,
});

/** «pure» — InvoiceItem[] → líneas Matias con montos e impuestos ya calculados. */
export const buildLines = (
  items: InvoiceItem[],
  d: MatiasProviderDefaults,
): MatiasLine[] =>
  items.map((item) => ({
    invoiced_quantity: String(item.quantity ?? 1),
    quantity_units_id: item.unitMeasureCode ?? d.quantityUnitsId,
    line_extension_amount: lineExtension(item).toFixed(2),
    free_of_charge_indicator: false,
    description: item.name,
    code: item.codeReference,
    type_item_identifications_id: d.typeItemIdentificationsId,
    reference_price_id: d.referencePriceId,
    price_amount: (item.price ?? 0).toFixed(2),
    base_quantity: String(item.quantity ?? 1),
    tax_totals: lineTaxTotals(item, (code) => d.taxIdByCode(code)),
  }));

/**
 * «pure» — Regla de negocio: por defecto un pago de contado en efectivo por el
 * total pagadero. Si el request trae detalles de pago, se traducen. Matias usa
 * `payment_method_id` (1 contado / 2 crédito) y `means_payment_id` (10 efectivo).
 */
export const buildPayments = (
  details: PaymentDetail[],
  payableAmount: number,
  d: MatiasProviderDefaults,
): MatiasPayment[] => {
  if (details.length === 0) {
    return [
      {
        payment_method_id: d.paymentMethodId,
        means_payment_id: d.meansPaymentId,
        value_paid: payableAmount.toFixed(2),
      },
    ];
  }
  return details.map((payment) => ({
    payment_method_id: payment.paymentForm ?? d.paymentMethodId,
    means_payment_id:
      payment.paymentMethodCode && /^\d+$/.test(payment.paymentMethodCode)
        ? Number(payment.paymentMethodCode)
        : d.meansPaymentId,
    value_paid: payment.amount ?? payableAmount.toFixed(2),
    payment_due_date: payment.dueDate,
  }));
};
