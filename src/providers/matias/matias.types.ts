/**
 * Types for the Matias API (UBL 2.1) format (subset used by the microservice).
 * Source of truth: https://docs.matias-api.com (endpoints POST /invoice,
 * POST /notes/credit). A diferencia de Factus (que calcula los montos en el
 * servidor y numera por `numbering_range_id`), Matias exige
 * `resolution_number`+`prefix`+`document_number` y los **montos ya calculados**
 * (`line_extension_amount`, `tax_totals`, `legal_monetary_totals`).
 */

export interface MatiasTaxTotal {
  tax_id: string;
  tax_amount: number;
  taxable_amount: number;
  percent: number;
}

export interface MatiasLine {
  invoiced_quantity: string;
  quantity_units_id: string;
  line_extension_amount: string;
  free_of_charge_indicator: boolean;
  description: string;
  code: string;
  type_item_identifications_id: string;
  reference_price_id: string;
  price_amount: string;
  base_quantity: string;
  tax_totals: MatiasTaxTotal[];
}

export interface MatiasPayment {
  payment_method_id: number;
  means_payment_id: number;
  value_paid: string;
  payment_due_date?: string;
}

export interface MatiasCustomer {
  country_id: string;
  city_id: string;
  identity_document_id: string;
  type_organization_id: number;
  tax_regime_id: number;
  tax_level_id: number;
  company_name: string;
  dni: string;
  mobile?: string;
  email?: string;
  address?: string;
  postal_code?: string;
}

export interface MatiasLegalMonetaryTotals {
  line_extension_amount: string;
  tax_exclusive_amount: string;
  tax_inclusive_amount: string;
  payable_amount: number;
}

/** Cabecera común a factura y nota crédito. */
export interface MatiasDocumentBase {
  resolution_number: string;
  prefix: string;
  document_number: string;
  notes?: string;
  operation_type_id: number;
  type_document_id: number;
  graphic_representation: number;
  send_email: number;
  currency_id?: number;
  payments: MatiasPayment[];
  customer: MatiasCustomer;
  lines: MatiasLine[];
  legal_monetary_totals: MatiasLegalMonetaryTotals;
  tax_totals: MatiasTaxTotal[];
}

export type MatiasInvoiceRequest = MatiasDocumentBase;

/** Referencia a la factura corregida (obligatoria en nota crédito). */
export interface MatiasBillingReference {
  number: string;
  date?: string;
  uuid?: string; // CUFE de la factura referenciada
}

/** Motivo de corrección DIAN de la nota crédito. */
export interface MatiasDiscrepancyResponse {
  reference_id: string;
  response_id: string;
}

export interface MatiasCreditNoteRequest extends MatiasDocumentBase {
  discrepancy_response: MatiasDiscrepancyResponse;
  billing_reference: MatiasBillingReference;
}

/**
 * Respuesta de creación/validación (leída de forma defensiva). Los campos
 * pueden llegar en la raíz o dentro de `response`/`data` según el endpoint.
 * `XmlDocumentKey` es el CUFE (factura) o CUDE (nota crédito).
 */
export interface MatiasDocumentResponse {
  success?: boolean;
  message?: string;
  XmlDocumentKey?: string;
  number?: string;
  prefix?: string;
  pdf?: { url?: string; path?: string };
  qr?: { url?: string; path?: string };
  AttachedDocument?: { url?: string; path?: string };
  response?: {
    StatusCode?: string;
    StatusDescription?: string;
    XmlDocumentKey?: string;
    XmlFileName?: string;
    [key: string]: unknown;
  };
  data?: Record<string, unknown>;
  [key: string]: unknown;
}
