import { CreditNoteResult } from '../domain/credit-note-result';
import { FactusBillResponse } from './factus.types';

/**
 * Lectura de la respuesta de creación/validación de nota crédito de Factus →
 * {@link CreditNoteResult} de dominio.
 *
 * «module» «pure» (M4) — función pura: la lectura defensiva (los campos pueden
 * llegar bajo `data.credit_note.*`, `data.bill.*`, `data.*` o anidados en
 * `data.links` según el endpoint/versión) se resuelve por composición y
 * construye el objeto de valor inmutable de una sola vez, sin estado
 * por-respuesta. La nota crédito se identifica por su número y su **CUDE**.
 */

const asString = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : String(value);

const pickCreditNote = (
  response: FactusBillResponse,
): Record<string, unknown> => {
  const data = response.data ?? {};
  return (data.credit_note ?? data.bill ?? data) as Record<string, unknown>;
};

/** «pure» — Response → CreditNoteResult inmutable. */
export const readFactusCreditNoteResponse = (
  response: FactusBillResponse,
): CreditNoteResult => {
  const note = pickCreditNote(response);
  const links = (note.links ?? {}) as Record<string, unknown>;
  return new CreditNoteResult({
    creditNoteNumber: asString(note.number) ?? asString(note.name),
    cude: asString(note.cude) ?? asString(note.cufe),
    qrUrl: asString(links.qr) ?? asString(note.qr) ?? asString(note.qr_image),
    publicUrl:
      asString(links.public_url) ??
      asString(note.public_url) ??
      asString(note.validation_url),
    pdfUrl: asString(links.pdf_url) ?? asString(note.pdf_url),
    xmlUrl: asString(links.xml_url) ?? asString(note.xml_url),
    raw: response,
  });
};
