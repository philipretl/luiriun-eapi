import { Invoice } from './domain/invoice.entity';
import { CreditNote } from './domain/credit-note.entity';
import { IssueResult } from './domain/issue-result';
import { CreditNoteResult } from './domain/credit-note-result';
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

/**
 * «pure orchestration» — Nueva operación añadida **sin modificar** `issueInvoice`
 * ni los proveedores existentes (Open/Closed en el eje de operaciones, M1). La
 * función interpreta el álgebra: compone la primitiva de transporte `post`
 * (reusada tal cual) con las primitivas propias de la nota crédito
 * (`creditNotePath`, `toCreditNoteRequest`, `fromCreditNoteResponse`). Es la
 * demostración viva del *Expression Problem*: agregar una operación = agregar
 * esta función.
 */
export const issueCreditNote = async (
  cap: ProviderCapabilities,
  creditNote: CreditNote,
): Promise<CreditNoteResult> => {
  const payload = await cap.toCreditNoteRequest(creditNote);
  const raw = await cap.post(cap.creditNotePath, payload);
  return cap.fromCreditNoteResponse(raw);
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
