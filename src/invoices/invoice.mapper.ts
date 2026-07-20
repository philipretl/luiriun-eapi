import { Injectable } from '@nestjs/common';
import { Invoice } from '@prisma/client';
import { InvoiceResponseDto } from './dto/invoice-response.dto';

/** Prisma entity → public DTO (hides raw provider payloads). */
@Injectable()
export class InvoiceMapper {
  toResponse(invoice: Invoice): InvoiceResponseDto {
    return {
      id: invoice.id,
      tenantId: invoice.tenantId,
      provider: invoice.provider,
      referenceCode: invoice.referenceCode,
      status: invoice.status,
      providerBillNumber: invoice.providerBillNumber,
      cufe: invoice.cufe,
      qrUrl: invoice.qrUrl,
      publicUrl: invoice.publicUrl,
      pdfUrl: invoice.pdfUrl,
      errorMessage: invoice.errorMessage,
      attempts: invoice.attempts,
      issuedAt: invoice.issuedAt,
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,
    };
  }
}
