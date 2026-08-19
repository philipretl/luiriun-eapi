import { IssueResult } from '../domain/issue-result';
import { MatiasDocumentResponse } from './matias.types';

/**
 * Lectura de la respuesta de emisión de Matias → {@link IssueResult} de dominio.
 *
 * «module» «pure» (M4) — función pura: construye el objeto de valor inmutable de
 * una sola vez, leyendo de forma defensiva (los campos pueden llegar en la raíz o
 * bajo `response`/`data`). `XmlDocumentKey` es el CUFE; las URLs de descarga vienen
 * directamente en `pdf.url`, `qr.url` y `AttachedDocument.url` (XML firmado).
 */

const asString = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : String(value);

/** «pure» — Response → IssueResult inmutable. */
export const readMatiasResponse = (
  response: MatiasDocumentResponse,
): IssueResult => {
  const inner = (response.response ?? {}) as Record<string, unknown>;
  const data = (response.data ?? {}) as Record<string, unknown>;
  const number =
    asString(response.number) ??
    asString(data.number) ??
    asString(inner.XmlFileName);
  return new IssueResult({
    providerBillNumber: number,
    cufe:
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
