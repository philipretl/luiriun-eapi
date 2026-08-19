import { CreditNoteResult } from '../domain/credit-note-result';
import { MatiasDocumentResponse } from './matias.types';

/**
 * Lectura de la respuesta de emisión de nota crédito de Matias →
 * {@link CreditNoteResult} de dominio.
 *
 * «module» «pure» (M4) — función pura que construye el VO inmutable de una sola
 * vez. A diferencia de la factura, el identificador fiscal es el **CUDE**
 * (también expuesto en `XmlDocumentKey`).
 */

const asString = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : String(value);

/** «pure» — Response → CreditNoteResult inmutable. */
export const readMatiasCreditNoteResponse = (
  response: MatiasDocumentResponse,
): CreditNoteResult => {
  const inner = (response.response ?? {}) as Record<string, unknown>;
  const data = (response.data ?? {}) as Record<string, unknown>;
  const number =
    asString(response.number) ??
    asString(data.number) ??
    asString(inner.XmlFileName);
  return new CreditNoteResult({
    creditNoteNumber: number,
    cude:
      asString(response.XmlDocumentKey) ??
      asString(inner.XmlDocumentKey) ??
      asString(data.XmlDocumentKey),
    qrUrl:
      asString(response.qr?.url) ??
      asString((data.qr as { url?: string })?.url),
    publicUrl: asString(response.pdf?.url),
    pdfUrl: asString(response.pdf?.url),
    xmlUrl: asString(response.AttachedDocument?.url),
    raw: response,
  });
};
