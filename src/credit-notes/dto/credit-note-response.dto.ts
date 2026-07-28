import { InvoiceStatus } from '@prisma/client';

/** Public representation of a credit note (without raw provider payloads). */
export interface CreditNoteResponseDto {
  id: string;
  tenantId: string;
  provider: string;
  referenceCode: string;
  correctionConceptCode: string;
  billNumber?: string | null;
  status: InvoiceStatus;
  providerCreditNoteNumber?: string | null;
  cude?: string | null;
  qrUrl?: string | null;
  publicUrl?: string | null;
  pdfUrl?: string | null;
  errorMessage?: string | null;
  attempts: number;
  issuedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
