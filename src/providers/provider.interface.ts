/**
 * Canonical contract that EVERY invoicing provider must implement.
 * The canonical model is provider-agnostic; each adapter maps
 * canonical ↔ its own format. Adding Alegra = a new class implementing this.
 *
 * The fields use the standard DIAN codes (which is what Factus v2 expects).
 */

export interface CanonicalTax {
  /** DIAN tax code (e.g. "01" = VAT). */
  code: string;
  /** Rate as a string (e.g. "19.00"). */
  rate: string;
}

export interface CanonicalPaymentDetail {
  /** 1 = cash, 2 = credit. */
  paymentForm?: number;
  /** DIAN payment method code (e.g. "10" cash, "42" bank transfer). */
  paymentMethodCode?: string;
  referenceCode?: string;
  /** Amount as a string. */
  amount?: string;
  /** Due date (YYYY-MM-DD), for credit. */
  dueDate?: string;
}

export interface CanonicalCustomer {
  /** Document type code (e.g. "13" national ID, "31" NIT). */
  identificationDocumentCode?: string;
  identification: string;
  dv?: string;
  /** Given names (natural person). */
  names?: string;
  company?: string;
  tradeName?: string;
  email?: string;
  phone?: string;
  address?: string;
  /** "1" = legal entity, "2" = natural person. */
  legalOrganizationCode?: string;
  /** Tribute code (e.g. "01" VAT, "ZZ" not applicable). */
  tributeCode?: string;
  /** Country code (e.g. "CO"). */
  countryCode?: string;
  /** DIAN municipality code (e.g. "11001" Bogotá). */
  municipalityCode?: string;
}

export interface CanonicalItem {
  codeReference: string;
  name: string;
  quantity: number;
  price: number;
  discountRate?: number;
  /** DIAN unit of measure code (e.g. "94"). */
  unitMeasureCode?: string;
  /** Product standard code (e.g. "999"). */
  standardCode?: string;
  taxes?: CanonicalTax[];
}

export interface CanonicalInvoice {
  tenantId: string;
  referenceCode: string;
  /** Document type (e.g. "01" sales invoice). */
  document?: string;
  /** Optional: if omitted, the provider resolves the range automatically. */
  numberingRangeId?: number;
  /** Operation type (e.g. "10" standard). */
  operationType?: string;
  sendEmail?: boolean;
  observation?: string;
  paymentDetails?: CanonicalPaymentDetail[];
  customer: CanonicalCustomer;
  items: CanonicalItem[];
}

export interface CanonicalIssueResult {
  providerBillNumber?: string;
  cufe?: string;
  qrUrl?: string;
  publicUrl?: string;
  pdfUrl?: string;
  xmlUrl?: string;
  raw: unknown;
}

export interface CanonicalInvoiceStatus {
  providerBillNumber?: string;
  status: string;
  raw: unknown;
}

export interface IInvoiceProvider {
  /** Unique provider key: 'factus' | 'alegra' | … */
  readonly key: string;

  /** Issues and validates an invoice with the provider/DIAN. */
  issueInvoice(input: CanonicalInvoice): Promise<CanonicalIssueResult>;

  /** Queries a document's status by its number. */
  getInvoice(providerBillNumber: string): Promise<CanonicalInvoiceStatus>;

  /** Downloads the PDF (buffer) or returns a signed URL. */
  downloadPdf(providerBillNumber: string): Promise<Buffer | { url: string }>;

  /**
   * Deletes/cancels a document by its `referenceCode`. Only valid while the
   * document is NOT yet validated by the DIAN (i.e. still pending). Used to
   * unblock the provider's "pending document" conflict.
   */
  deleteInvoice(referenceCode: string): Promise<unknown>;
}
