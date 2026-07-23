import { CreditNoteResult } from '../domain/credit-note-result';
import { FactusBillResponse } from './factus.types';

/**
 * Lectura de la respuesta de creación/validación de nota crédito de Factus →
 * {@link CreditNoteResult} de dominio.
 *
 * «module» «pure» (M4) — función pura que construye el objeto de valor inmutable
 * de una sola vez, sin estado por-respuesta.
 *
 * IMPORTANTE (difiere de la factura): en la respuesta de nota crédito, los datos
 * **propios** de la NC están directamente en `data.*` (`data.number`,
 * `data.cude`, `data.links`); `data.bill` es la **factura referenciada** (su
 * `number`/`cufe`), no la nota crédito. Las URLs de descarga (pdf/xml) no vienen
 * en la respuesta y las construye el provider a partir del número.
 */

const asString = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : String(value);

/** «pure» — Response → CreditNoteResult inmutable. */
export const readFactusCreditNoteResponse = (
  response: FactusBillResponse,
): CreditNoteResult => {
  const data = (response.data ?? {}) as Record<string, unknown>;
  const links = (data.links ?? {}) as Record<string, unknown>;
  return new CreditNoteResult({
    creditNoteNumber: asString(data.number) ?? asString(data.name),
    cude: asString(data.cude) ?? asString(data.cufe),
    qrUrl: asString(links.qr) ?? asString(data.qr),
    publicUrl: asString(links.public_url) ?? asString(data.public_url),
    pdfUrl: asString(links.pdf_url) ?? asString(data.pdf_url),
    xmlUrl: asString(links.xml_url) ?? asString(data.xml_url),
    raw: response,
  });
};
