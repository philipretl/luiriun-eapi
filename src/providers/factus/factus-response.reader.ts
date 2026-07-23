import { IssueResult } from '../domain/issue-result';
import { FactusBillResponse } from './factus.types';

/**
 * Lectura de la respuesta de creación/validación de Factus → {@link IssueResult}
 * de dominio.
 *
 * «module» «pure» (M4) — función pura: la lectura defensiva (los campos pueden
 * llegar bajo `data.bill.*`, `data.*` o anidados en `data.links` según el
 * endpoint/versión) se resuelve por composición y construye el objeto de valor
 * inmutable de una sola vez, sin estado por-respuesta.
 */

const asString = (value: unknown): string | undefined =>
  value === undefined || value === null ? undefined : String(value);

const pickBill = (response: FactusBillResponse): Record<string, unknown> => {
  const data = response.data ?? {};
  return (data.bill ?? data) as Record<string, unknown>;
};

/** «pure» — Response → IssueResult inmutable. */
export const readFactusResponse = (
  response: FactusBillResponse,
): IssueResult => {
  const bill = pickBill(response);
  const links = (bill.links ?? {}) as Record<string, unknown>;
  return new IssueResult({
    providerBillNumber: asString(bill.number) ?? asString(bill.name),
    cufe: asString(bill.cufe) ?? asString(bill.cude),
    qrUrl:
      asString(links.qr) ?? asString(bill.qr) ?? asString(bill.qr_image),
    publicUrl:
      asString(links.public_url) ??
      asString(bill.public_url) ??
      asString(bill.validation_url),
    pdfUrl: asString(links.pdf_url) ?? asString(bill.pdf_url),
    xmlUrl: asString(links.xml_url) ?? asString(bill.xml_url),
    raw: response,
  });
};
