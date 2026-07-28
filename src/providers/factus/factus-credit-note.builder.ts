import { CreditNote } from '../domain/credit-note.entity';
import { FactusCreditNoteRequest } from './factus.types';
import {
  buildCustomer,
  buildItems,
  buildPaymentDetails,
} from './factus-sections';

/**
 * Traducción de la entidad de dominio {@link CreditNote} al formato **v2** de
 * Factus (POST /v2/credit-notes/validate).
 *
 * «module» «pure» (M4) — pipeline puro por composición: reúsa las secciones
 * cliente/ítems/pagos compartidas ({@link ./factus-sections}) y añade solo la
 * cabecera propia de la nota crédito. Los valores por defecto DIAN se aíslan en
 * {@link applyCreditNoteDefaults}. Referencialmente transparente: misma entrada →
 * mismo payload.
 */

/**
 * «pure» — Regla de negocio R2: valores por defecto de la nota crédito.
 * `customization_id` 20 = nota crédito **con** referencia a factura electrónica
 * (Factus lo asume si no se envía). El cliente es opcional: si la entidad no lo
 * trae, se omite y Factus lo copia de la factura `bill_number`.
 */
export const applyCreditNoteDefaults = (
  partial: Omit<
    FactusCreditNoteRequest,
    'customization_id' | 'numbering_range_id'
  >,
  creditNote: CreditNote,
): FactusCreditNoteRequest => ({
  ...partial,
  customization_id: creditNote.customizationId ?? '20',
  numbering_range_id: creditNote.numberingRangeId ?? 0,
});

/** «pure» — CreditNote → FactusCreditNoteRequest por composición. */
export const buildFactusCreditNoteRequest = (
  creditNote: CreditNote,
): FactusCreditNoteRequest =>
  applyCreditNoteDefaults(
    {
      reference_code: creditNote.referenceCode,
      correction_concept_code: creditNote.correctionConceptCode,
      bill_number: creditNote.billNumber,
      observation: creditNote.observation,
      payment_details: buildPaymentDetails(creditNote.paymentDetails),
      customer: creditNote.customer
        ? buildCustomer(creditNote.customer)
        : undefined,
      items: buildItems(creditNote.items),
    },
    creditNote,
  );
