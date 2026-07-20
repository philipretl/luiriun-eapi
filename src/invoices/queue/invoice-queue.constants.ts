/** Name of the BullMQ invoice issuance queue. */
export const INVOICE_ISSUE_QUEUE = 'invoice-issue';

/** Data carried by each issuance job. */
export interface InvoiceIssueJobData {
  invoiceId: string;
}
