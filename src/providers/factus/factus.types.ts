/**
 * Types for the Factus API **v2** format (subset used by the microservice).
 * Source of truth: the official v2 collection (POST /v2/bills/validate).
 */

export interface FactusTokenResponse {
  token_type: string;
  expires_in: number;
  access_token: string;
  refresh_token: string;
}

export interface FactusPaymentDetail {
  payment_form: number;
  payment_method_code: string;
  reference_code?: string;
  amount?: string;
  due_date?: string;
}

export interface FactusCustomer {
  identification_document_code?: string;
  identification: string;
  dv?: string;
  names?: string;
  company?: string;
  trade_name?: string;
  address?: string;
  email?: string;
  phone?: string;
  legal_organization_code?: string;
  tribute_code?: string;
  country_code?: string;
  municipality_code?: string;
}

export interface FactusItemTax {
  code: string;
  rate: string;
}

export interface FactusItem {
  code_reference: string;
  name: string;
  quantity: string;
  discount_rate: string;
  price: string;
  unit_measure_code: string;
  standard_code: string;
  taxes: FactusItemTax[];
}

export interface FactusBillRequest {
  reference_code: string;
  document: string;
  numbering_range_id: number;
  operation_type: string;
  send_email: boolean;
  observation?: string;
  payment_details: FactusPaymentDetail[];
  customer: FactusCustomer;
  items: FactusItem[];
}

/**
 * Credit-note creation/validation request (Factus v2, POST
 * /v2/credit-notes/validate). Reuses the customer/item/payment shapes of the
 * invoice; adds the correction concept, the operation type and the reference to
 * the corrected invoice. `customer` is optional: if omitted, Factus copies it
 * from the invoice referenced by `bill_number`.
 */
export interface FactusCreditNoteRequest {
  reference_code: string;
  correction_concept_code: string;
  customization_id: string;
  bill_number?: string;
  numbering_range_id: number;
  observation?: string;
  payment_details: FactusPaymentDetail[];
  customer?: FactusCustomer;
  items: FactusItem[];
}

/**
 * Creation/validation response. The exact shape is read defensively
 * (`data.bill.*` with fallbacks). QR/public/PDF URLs arrive nested under
 * `data.links` in the v2 validate response.
 */
export interface FactusBillResponse {
  status?: string;
  message?: string;
  data?: {
    bill?: Record<string, unknown>;
    links?: {
      qr?: string;
      public_url?: string;
      pdf_url?: string;
      xml_url?: string;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  [key: string]: unknown;
}
