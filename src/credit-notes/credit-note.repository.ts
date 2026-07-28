import { Injectable } from '@nestjs/common';
import { PrismaService } from 'nestjs-prisma';
import { CreditNote, InvoiceStatus, Prisma } from '@prisma/client';
import {
  CreateCreditNoteData,
  ICreditNoteRepository,
  UpdateCreditNoteResult,
} from './credit-note.repository.interface';

/**
 * The only layer that touches Prisma for credit notes (luriun-api convention).
 */
@Injectable()
export class CreditNoteRepository implements ICreditNoteRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateCreditNoteData): Promise<CreditNote> {
    return this.prisma.creditNote.create({
      data: {
        tenantId: data.tenantId,
        provider: data.provider,
        idempotencyKey: data.idempotencyKey,
        referenceCode: data.referenceCode,
        correctionConceptCode: data.correctionConceptCode,
        customizationId: data.customizationId,
        billNumber: data.billNumber,
        requestPayload: data.requestPayload,
        callbackUrl: data.callbackUrl,
        status: InvoiceStatus.PENDING,
      },
    });
  }

  findById(id: string): Promise<CreditNote | null> {
    return this.prisma.creditNote.findFirst({
      where: { id, isDeleted: false },
    });
  }

  findByIdempotencyKey(key: string): Promise<CreditNote | null> {
    return this.prisma.creditNote.findUnique({
      where: { idempotencyKey: key },
    });
  }

  list(limit: number, cursor?: string): Promise<CreditNote[]> {
    return this.prisma.creditNote.findMany({
      where: { isDeleted: false },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
  }

  setStatus(id: string, status: InvoiceStatus): Promise<CreditNote> {
    return this.prisma.creditNote.update({ where: { id }, data: { status } });
  }

  async incrementAttempts(id: string): Promise<void> {
    await this.prisma.creditNote.update({
      where: { id },
      data: { attempts: { increment: 1 } },
    });
  }

  saveResult(id: string, result: UpdateCreditNoteResult): Promise<CreditNote> {
    return this.prisma.creditNote.update({
      where: { id },
      data: {
        status: result.status,
        providerCreditNoteNumber: result.providerCreditNoteNumber,
        cude: result.cude,
        qrUrl: result.qrUrl,
        publicUrl: result.publicUrl,
        pdfUrl: result.pdfUrl,
        xmlUrl: result.xmlUrl,
        providerRawResponse: result.providerRawResponse,
        errorCode: result.errorCode,
        errorMessage: result.errorMessage,
        issuedAt: result.issuedAt,
      },
    });
  }

  async addEvent(
    creditNoteId: string,
    type: string,
    detail?: Prisma.InputJsonValue,
  ): Promise<void> {
    await this.prisma.creditNoteEvent.create({
      data: { creditNoteId, type, detail },
    });
  }
}
