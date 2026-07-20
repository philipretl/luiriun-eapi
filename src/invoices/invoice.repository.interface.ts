import { Invoice, InvoiceStatus, Prisma } from '@prisma/client';

export interface CreateInvoiceData {
  tenantId: string;
  provider: string;
  idempotencyKey: string;
  referenceCode: string;
  requestPayload: Prisma.InputJsonValue;
  callbackUrl?: string;
}

export interface UpdateInvoiceResult {
  status: InvoiceStatus;
  providerBillNumber?: string | null;
  cufe?: string | null;
  qrUrl?: string | null;
  publicUrl?: string | null;
  pdfUrl?: string | null;
  xmlUrl?: string | null;
  providerRawResponse?: Prisma.InputJsonValue;
  errorCode?: string | null;
  errorMessage?: string | null;
  issuedAt?: Date | null;
}

export interface IInvoiceRepository {
  create(data: CreateInvoiceData): Promise<Invoice>;
  findById(id: string): Promise<Invoice | null>;
  findByIdempotencyKey(key: string): Promise<Invoice | null>;
  list(limit: number, cursor?: string): Promise<Invoice[]>;
  setStatus(id: string, status: InvoiceStatus): Promise<Invoice>;
  incrementAttempts(id: string): Promise<void>;
  saveResult(id: string, result: UpdateInvoiceResult): Promise<Invoice>;
  addEvent(
    invoiceId: string,
    type: string,
    detail?: Prisma.InputJsonValue,
  ): Promise<void>;
}
