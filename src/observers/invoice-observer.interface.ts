/**
 * Observer pattern for invoicing events.
 *
 * The `InvoiceEventsSubject` (observable subject) notifies all registered
 * observers when an invoice is processed. Each observer reacts independently
 * (send an email to the customer, to the seller, webhook, metrics, …) without
 * the emitter knowing their details.
 *
 * Adding a new reaction = create a class that implements IInvoiceObserver and
 * register it in the array of the INVOICE_OBSERVERS_TOKEN token. Zero changes
 * to the subject or to whatever triggers the event.
 */

export interface InvoiceParty {
  name?: string;
  email?: string;
}

export interface InvoiceProcessedEvent {
  invoiceId: string;
  referenceCode: string;
  provider: string;
  /** ISSUED = issued and validated; FAILED = rejected by the provider/DIAN. */
  status: 'ISSUED' | 'FAILED';
  providerBillNumber?: string;
  cufe?: string;
  publicUrl?: string;
  pdfUrl?: string;
  total?: number;
  errorMessage?: string;
  /** End customer (buyer). */
  customer: InvoiceParty;
  /** Seller that originated the sale. */
  seller: InvoiceParty;
  processedAt: string;
}

export interface IInvoiceObserver {
  /** Stable name for logs/diagnostics. */
  readonly name: string;
  /** Reacts to a processed invoice. Must not throw: handles its own error. */
  onInvoiceProcessed(event: InvoiceProcessedEvent): Promise<void>;
}
