import {
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Invoice, InvoiceStatus, Prisma } from '@prisma/client';
import { I18nService } from 'nestjs-i18n';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { InvoiceResponseDto } from './dto/invoice-response.dto';
import { InvoiceMapper } from './invoice.mapper';
import { IInvoiceRepository } from './invoice.repository.interface';
import { INVOICE_REPOSITORY_TOKEN } from '../types/tokens/injection.tokens';
import { InvoiceProviderContext } from '../providers/provider.context';
import { deleteInvoice } from '../providers/provider.operations';
import { ProviderRequestError } from '../providers/provider.errors';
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
    private readonly providers: InvoiceProviderContext,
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

  /**
   * Deletes/cancels an invoice at the provider (e.g. Factus) and marks it
   * CANCELLED locally. Only allowed while the invoice is NOT yet validated by
   * the DIAN (i.e. not ISSUED). Useful to unblock the provider's
   * "pending document" conflict.
   */
  async delete(id: string): Promise<InvoiceResponseDto> {
    const invoice = await this.getOrThrow(id);

    if (invoice.status === InvoiceStatus.ISSUED) {
      throw new ConflictException(
        this.i18n.translate(
          TRANSLATION_KEYS.INVOICES.ERRORS.CANNOT_DELETE_VALIDATED,
        ),
      );
    }

    const provider = this.providers.resolve(invoice.provider);
    try {
      await deleteInvoice(provider, invoice.referenceCode);
    } catch (err) {
      // 404 = the document no longer exists at the provider (already deleted
      // or never created). DELETE is idempotent: the goal (no pending doc) is
      // already met, so we still cancel it locally instead of failing.
      if (err instanceof ProviderRequestError && err.status === 404) {
        this.logger.warn(
          `Factura ${invoice.id} (${invoice.referenceCode}) ya no existe en ${invoice.provider}; se marca CANCELLED localmente.`,
        );
      } else if (err instanceof ProviderRequestError) {
        // Surface the provider's real status instead of a generic 500.
        throw new HttpException(
          err.message,
          err.status ?? HttpStatus.BAD_GATEWAY,
        );
      } else {
        throw err;
      }
    }

    const cancelled = await this.repo.setStatus(
      invoice.id,
      InvoiceStatus.CANCELLED,
    );
    await this.repo.addEvent(invoice.id, 'CANCELLED');
    this.logger.log(
      `Factura ${invoice.id} (${invoice.referenceCode}) eliminada en ${invoice.provider} y marcada CANCELLED.`,
    );

    return this.mapper.toResponse(cancelled);
  }

  async list(limit: number, cursor?: string): Promise<InvoiceResponseDto[]> {
    const invoices = await this.repo.list(limit, cursor);
    const responses: InvoiceResponseDto[] = [];
    for (const invoice of invoices) {
      responses.push(this.mapper.toResponse(invoice));
    }
    return responses;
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
