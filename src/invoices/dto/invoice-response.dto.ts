import { InvoiceStatus } from '@prisma/client';

/** Public representation of an invoice (without raw provider payloads). */
export interface InvoiceResponseDto {
  id: string;
  tenantId: string;
  provider: string;
  referenceCode: string;
  status: InvoiceStatus;
  providerBillNumber?: string | null;
  cufe?: string | null;
  qrUrl?: string | null;
  publicUrl?: string | null;
  pdfUrl?: string | null;
  errorMessage?: string | null;
  attempts: number;
  issuedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
