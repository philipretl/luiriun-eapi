import { Injectable } from '@nestjs/common';
import { PrismaService } from 'nestjs-prisma';
import { Invoice, InvoiceStatus, Prisma } from '@prisma/client';
import {
  CreateInvoiceData,
  IInvoiceRepository,
  UpdateInvoiceResult,
} from './invoice.repository.interface';

/**
 * The only layer that touches Prisma for invoices (luriun-api convention).
 */
@Injectable()
export class InvoiceRepository implements IInvoiceRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateInvoiceData): Promise<Invoice> {
    return this.prisma.invoice.create({
      data: {
        tenantId: data.tenantId,
        provider: data.provider,
        idempotencyKey: data.idempotencyKey,
        referenceCode: data.referenceCode,
        requestPayload: data.requestPayload,
        callbackUrl: data.callbackUrl,
        status: InvoiceStatus.PENDING,
      },
    });
  }

  findById(id: string): Promise<Invoice | null> {
    return this.prisma.invoice.findFirst({ where: { id, isDeleted: false } });
  }

  findByIdempotencyKey(key: string): Promise<Invoice | null> {
    return this.prisma.invoice.findUnique({ where: { idempotencyKey: key } });
  }

  list(limit: number, cursor?: string): Promise<Invoice[]> {
    return this.prisma.invoice.findMany({
      where: { isDeleted: false },
      orderBy: { createdAt: 'desc' },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
  }

  setStatus(id: string, status: InvoiceStatus): Promise<Invoice> {
    return this.prisma.invoice.update({ where: { id }, data: { status } });
  }

  async incrementAttempts(id: string): Promise<void> {
    await this.prisma.invoice.update({
      where: { id },
      data: { attempts: { increment: 1 } },
    });
  }

  saveResult(id: string, result: UpdateInvoiceResult): Promise<Invoice> {
    return this.prisma.invoice.update({
      where: { id },
      data: {
        status: result.status,
        providerBillNumber: result.providerBillNumber,
        cufe: result.cufe,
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
    invoiceId: string,
    type: string,
    detail?: Prisma.InputJsonValue,
  ): Promise<void> {
    await this.prisma.invoiceEvent.create({
      data: { invoiceId, type, detail },
    });
  }
}
