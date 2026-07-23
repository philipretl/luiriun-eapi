import { Invoice } from './domain/invoice.entity';
import { IssueResult } from './domain/issue-result';
import { InvoiceStatusResult } from './domain/invoice-status-result';
import { ProviderCapabilities } from './provider.interface';

/**
 * «module» — Operaciones de facturación como **funciones que interpretan** el
 * álgebra {@link ProviderCapabilities} (tagless final, M1). Cada operación
 * compone las primitivas del proveedor; los proveedores concretos no conocen
 * estas funciones. **Añadir una operación nueva** (p. ej. `issueCreditNote`) =
 * añadir una función aquí, sin tocar los proveedores existentes.
 */

/** «pure orchestration» */
export const issueInvoice = async (
  cap: ProviderCapabilities,
  invoice: Invoice,
): Promise<IssueResult> => {
  const payload = await cap.toRequest(invoice);
  const raw = await cap.post(cap.issuePath, payload);
  return cap.fromResponse(raw);
};

/** «pure orchestration» */
export const getInvoice = async (
  cap: ProviderCapabilities,
  providerBillNumber: string,
): Promise<InvoiceStatusResult> => {
  const raw = await cap.get(cap.statusPath(providerBillNumber));
  return cap.toStatus(providerBillNumber, raw);
};

/** «pure orchestration» */
export const downloadPdf = (
  cap: ProviderCapabilities,
  providerBillNumber: string,
): Promise<Buffer | { url: string }> => cap.pdf(providerBillNumber);

/** «pure orchestration» */
export const deleteInvoice = (
  cap: ProviderCapabilities,
  referenceCode: string,
): Promise<unknown> => cap.del(cap.deletePath(referenceCode));
