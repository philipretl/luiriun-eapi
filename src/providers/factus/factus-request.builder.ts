import { Invoice } from '../domain/invoice.entity';
import { FactusBillRequest } from './factus.types';
import {
  buildCustomer,
  buildItems,
  buildPaymentDetails,
} from './factus-sections';

/**
 * Traducción de la entidad de dominio {@link Invoice} al formato **v2** de Factus.
 *
 * «module» «pure» (M4) — pipeline puro por composición de funciones: la entrada
 * es el dato (`Invoice`), no un campo de un objeto con estado. Cada sub-función
 * es referencialmente transparente. Las secciones cliente/ítems/pagos se reúsan
 * desde {@link ./factus-sections} (compartidas con la nota crédito) y los valores
 * por defecto DIAN se aíslan en {@link applyDianDefaults}.
 */

/**
 * «pure» — Regla de negocio R1: valores por defecto del payload DIAN/Factus,
 * aislados del armado de las secciones. Por defecto Factus envía el correo
 * oficial (con PDF/XML) al CLIENTE; el correo al VENDEDOR lo maneja el Observer.
 */
export const applyDianDefaults = (
  partial: Omit<
    FactusBillRequest,
    'document' | 'numbering_range_id' | 'operation_type' | 'send_email'
  >,
  invoice: Invoice,
): FactusBillRequest => ({
  ...partial,
  document: invoice.document ?? '01',
  numbering_range_id: invoice.numberingRangeId ?? 0,
  operation_type: invoice.operationType ?? '10',
  send_email: invoice.sendEmail ?? true,
});

/** «pure» — Invoice → FactusBillRequest por composición. */
export const buildFactusRequest = (invoice: Invoice): FactusBillRequest =>
  applyDianDefaults(
    {
      reference_code: invoice.referenceCode,
      observation: invoice.observation,
      payment_details: buildPaymentDetails(invoice.paymentDetails),
      customer: buildCustomer(invoice.customer),
      items: buildItems(invoice.items),
    },
    invoice,
  );
