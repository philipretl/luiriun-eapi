import { Injectable } from '@nestjs/common';
import { CreditNote } from '@prisma/client';
import { CreditNoteResponseDto } from './dto/credit-note-response.dto';

/** Prisma entity → public DTO (hides raw provider payloads). */
@Injectable()
export class CreditNoteMapper {
  toResponse(creditNote: CreditNote): CreditNoteResponseDto {
    return {
      id: creditNote.id,
      tenantId: creditNote.tenantId,
      provider: creditNote.provider,
      referenceCode: creditNote.referenceCode,
      correctionConceptCode: creditNote.correctionConceptCode,
      billNumber: creditNote.billNumber,
      status: creditNote.status,
      providerCreditNoteNumber: creditNote.providerCreditNoteNumber,
      cude: creditNote.cude,
      qrUrl: creditNote.qrUrl,
      publicUrl: creditNote.publicUrl,
      pdfUrl: creditNote.pdfUrl,
      errorMessage: creditNote.errorMessage,
      attempts: creditNote.attempts,
      issuedAt: creditNote.issuedAt,
      createdAt: creditNote.createdAt,
      updatedAt: creditNote.updatedAt,
    };
  }
}
