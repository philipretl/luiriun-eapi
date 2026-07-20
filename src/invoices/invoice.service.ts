import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Invoice, Prisma } from '@prisma/client';
import { I18nService } from 'nestjs-i18n';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { InvoiceResponseDto } from './dto/invoice-response.dto';
import { InvoiceMapper } from './invoice.mapper';
import { IInvoiceRepository } from './invoice.repository.interface';
import { INVOICE_REPOSITORY_TOKEN } from '../types/tokens/injection.tokens';
import {
  INVOICE_ISSUE_QUEUE,
  InvoiceIssueJobData,
} from './queue/invoice-queue.constants';
import { TRANSLATION_KEYS } from '../i18n/translation.keys.const';

export interface EnqueueResult {
  id: string;
  status: string;
  deduplicated: boolean;
}

/**
 * Orchestrates invoice issuance: validates idempotency, persists in the
 * PENDING state and enqueues the job. The provider call happens in the processor.
 */
@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly repo: IInvoiceRepository,
    @InjectQueue(INVOICE_ISSUE_QUEUE)
    private readonly queue: Queue<InvoiceIssueJobData>,
    private readonly mapper: InvoiceMapper,
    private readonly config: ConfigService,
    private readonly i18n: I18nService,
  ) {}

  /**
   * Enqueues the issuance. Idempotent by `idempotencyKey`: if an invoice with
   * that key already exists, returns the existing one without re-enqueueing (deduplicated).
   */
  async enqueue(
    dto: CreateInvoiceDto,
    idempotencyKey: string,
  ): Promise<EnqueueResult> {
    const existing = await this.repo.findByIdempotencyKey(idempotencyKey);
    if (existing) {
      this.logger.log(
        `Idempotencia: factura ${existing.id} ya existe para la clave ${idempotencyKey}.`,
      );
      return {
        id: existing.id,
        status: existing.status,
        deduplicated: true,
      };
    }

    const provider =
      dto.provider ?? this.config.getOrThrow<string>('defaultProvider');

    const invoice = await this.repo.create({
      tenantId: dto.tenantId,
      provider,
      idempotencyKey,
      referenceCode: dto.referenceCode,
      requestPayload: dto as unknown as Prisma.InputJsonValue,
      callbackUrl: dto.callbackUrl,
    });

    await this.repo.addEvent(invoice.id, 'ENQUEUED');
    await this.queue.add(
      'issue',
      { invoiceId: invoice.id },
      {
        jobId: invoice.id,
        attempts: 5,
        backoff: { type: 'exponential', delay: 3000 },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    this.logger.log(
      `Factura ${invoice.id} (${dto.referenceCode}) encolada para ${provider}.`,
    );
    return { id: invoice.id, status: invoice.status, deduplicated: false };
  }

  async findById(id: string): Promise<InvoiceResponseDto> {
    const invoice = await this.getOrThrow(id);
    return this.mapper.toResponse(invoice);
  }

  async list(limit: number, cursor?: string): Promise<InvoiceResponseDto[]> {
    const invoices = await this.repo.list(limit, cursor);
    return invoices.map((i) => this.mapper.toResponse(i));
  }

  private async getOrThrow(id: string): Promise<Invoice> {
    const invoice = await this.repo.findById(id);
    if (!invoice) {
      throw new NotFoundException(
        this.i18n.translate(TRANSLATION_KEYS.INVOICES.ERRORS.NOT_FOUND),
      );
    }
    return invoice;
  }
}
