import { Invoice } from '../domain/invoice.entity';
import { MatiasProviderDefaults } from './matias.defaults';
import { buildCustomer, buildLines, buildPayments } from './matias-sections';
import { aggregateTaxTotals, legalMonetaryTotals } from './matias-totals';
import { MatiasInvoiceRequest } from './matias.types';

/**
 * Traducción de la entidad de dominio {@link Invoice} al formato Matias
 * (POST /invoice, UBL 2.1).
 *
 * «module» «pure» (M4) — pipeline puro por composición: reúsa las secciones
 * compartidas (cliente/líneas/pagos) y deriva los totales con las funciones puras
 * de {@link ./matias-totals}. La **numeración** (resolution/prefix/número) llega
 * ya resuelta como parámetro `numbering` (el provider la obtiene del consecutivo
 * persistido antes de construir la petición), de modo que este builder sigue
 * siendo referencialmente transparente.
 */

export interface MatiasNumbering {
  resolutionNumber: string;
  prefix: string;
  documentNumber: string;
  typeDocumentId: number;
  operationTypeId: number;
}

/** «pure» — Invoice → MatiasInvoiceRequest por composición. */
export const buildMatiasInvoiceRequest = (
  invoice: Invoice,
  numbering: MatiasNumbering,
  d: MatiasProviderDefaults,
  options: {
    sendEmail: boolean;
    graphicRepresentation: boolean;
    currencyId?: number;
  },
): MatiasInvoiceRequest => {
  const lines = buildLines(invoice.items, d);
  const totals = legalMonetaryTotals(lines);
  return {
    resolution_number: numbering.resolutionNumber,
    prefix: numbering.prefix,
    document_number: numbering.documentNumber,
    notes: invoice.observation,
    operation_type_id: numbering.operationTypeId,
    type_document_id: numbering.typeDocumentId,
    graphic_representation: options.graphicRepresentation ? 1 : 0,
    send_email: (invoice.sendEmail ?? options.sendEmail) ? 1 : 0,
    currency_id: options.currencyId,
    payments: buildPayments(invoice.paymentDetails, totals.payable_amount, d),
    customer: buildCustomer(invoice.customer, d),
    lines,
    legal_monetary_totals: totals,
    tax_totals: aggregateTaxTotals(lines),
  };
};
