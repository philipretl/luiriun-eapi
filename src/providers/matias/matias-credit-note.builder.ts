import { CreditNote } from '../domain/credit-note.entity';
import { MatiasProviderDefaults } from './matias.defaults';
import { MatiasNumbering } from './matias-request.builder';
import { buildCustomer, buildLines, buildPayments } from './matias-sections';
import { aggregateTaxTotals, legalMonetaryTotals } from './matias-totals';
import { MatiasCreditNoteRequest } from './matias.types';

/**
 * Traducción de la entidad de dominio {@link CreditNote} al formato Matias
 * (POST /notes/credit, UBL 2.1).
 *
 * «module» «pure» (M4) — pipeline puro por composición: reúsa las mismas
 * secciones y funciones de totales que la factura (Criterio 3.1) y añade solo la
 * cabecera propia de la nota crédito: `discrepancy_response` (motivo de
 * corrección DIAN) y `billing_reference` (factura corregida: número, fecha y CUFE
 * cuando el request los aporta). El cliente es obligatorio en Matias: si la
 * entidad no lo trae, el provider debe rechazar antes (no se inventa aquí).
 */
export const buildMatiasCreditNoteRequest = (
  creditNote: CreditNote,
  numbering: MatiasNumbering,
  d: MatiasProviderDefaults,
  options: {
    sendEmail: boolean;
    graphicRepresentation: boolean;
    currencyId?: number;
    discrepancyResponseId: string;
  },
): MatiasCreditNoteRequest => {
  const lines = buildLines(creditNote.items, d);
  const totals = legalMonetaryTotals(lines);
  const referencedNumber = creditNote.billNumber ?? creditNote.referenceCode;
  return {
    resolution_number: numbering.resolutionNumber,
    prefix: numbering.prefix,
    document_number: numbering.documentNumber,
    notes: creditNote.observation,
    operation_type_id: numbering.operationTypeId,
    type_document_id: numbering.typeDocumentId,
    graphic_representation: options.graphicRepresentation ? 1 : 0,
    send_email: (creditNote.sendEmail ?? options.sendEmail) ? 1 : 0,
    currency_id: options.currencyId,
    discrepancy_response: {
      reference_id: referencedNumber,
      // El código de concepto de corrección DIAN se transporta como response_id.
      response_id:
        creditNote.correctionConceptCode || options.discrepancyResponseId,
    },
    billing_reference: {
      number: referencedNumber,
      date: creditNote.referencedInvoiceDate,
      uuid: creditNote.referencedInvoiceUuid,
    },
    payments: buildPayments(
      creditNote.paymentDetails,
      totals.payable_amount,
      d,
    ),
    customer: buildCustomer(creditNote.customer!, d),
    lines,
    legal_monetary_totals: totals,
    tax_totals: aggregateTaxTotals(lines),
  };
};
