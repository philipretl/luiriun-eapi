/**
 * Observer pattern for invoicing events, reformulado con **HOF** (M4).
 *
 * The `InvoiceEventsSubject` (observable subject) notifies all registered
 * reactions when an invoice is processed. Each reaction reacts independently
 * (send an email to the customer, to the seller, webhook, metrics, …) without
 * the emitter knowing their details.
 *
 * En vez de una interfaz de un solo método envuelta en una clase `@Injectable`,
 * una reacción es una **función** `InvoiceReaction` con un `name` asociado para
 * diagnóstico (`NamedReaction`). Añadir una reacción nueva = una función nueva
 * registrada en el array del token INVOICE_OBSERVERS_TOKEN. Cero cambios al
 * subject ni a quien dispara el evento.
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

/**
 * Reacción a una factura procesada (M4): función que recibe el evento. Debe
 * gestionar su propio error; el subject además la aísla en un try/catch.
 */
export type InvoiceReaction = (event: InvoiceProcessedEvent) => Promise<void>;

/** Reacción con un nombre estable para logs/diagnóstico (`/health`). */
export interface NamedReaction {
  readonly name: string;
  readonly react: InvoiceReaction;
}
