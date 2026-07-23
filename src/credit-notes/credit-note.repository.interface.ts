import { CreditNote, InvoiceStatus, Prisma } from '@prisma/client';

export interface CreateCreditNoteData {
  tenantId: string;
  provider: string;
  idempotencyKey: string;
  referenceCode: string;
  correctionConceptCode: string;
  customizationId?: string;
  billNumber?: string;
  requestPayload: Prisma.InputJsonValue;
  callbackUrl?: string;
}

export interface UpdateCreditNoteResult {
  status: InvoiceStatus;
  providerCreditNoteNumber?: string | null;
  cude?: string | null;
  qrUrl?: string | null;
  publicUrl?: string | null;
  pdfUrl?: string | null;
  xmlUrl?: string | null;
  providerRawResponse?: Prisma.InputJsonValue;
  errorCode?: string | null;
  errorMessage?: string | null;
  issuedAt?: Date | null;
}

export interface ICreditNoteRepository {
  create(data: CreateCreditNoteData): Promise<CreditNote>;
  findById(id: string): Promise<CreditNote | null>;
  findByIdempotencyKey(key: string): Promise<CreditNote | null>;
  list(limit: number, cursor?: string): Promise<CreditNote[]>;
  setStatus(id: string, status: InvoiceStatus): Promise<CreditNote>;
  incrementAttempts(id: string): Promise<void>;
  saveResult(id: string, result: UpdateCreditNoteResult): Promise<CreditNote>;
  addEvent(
    creditNoteId: string,
    type: string,
    detail?: Prisma.InputJsonValue,
  ): Promise<void>;
}
