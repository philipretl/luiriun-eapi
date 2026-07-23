import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { CreditNote, Prisma } from '@prisma/client';
import { I18nService } from 'nestjs-i18n';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';
import { CreditNoteResponseDto } from './dto/credit-note-response.dto';
import { CreditNoteMapper } from './credit-note.mapper';
import { ICreditNoteRepository } from './credit-note.repository.interface';
import { CREDIT_NOTE_REPOSITORY_TOKEN } from '../types/tokens/injection.tokens';
import {
  CREDIT_NOTE_ISSUE_QUEUE,
  CreditNoteIssueJobData,
} from './queue/credit-note-queue.constants';
import { TRANSLATION_KEYS } from '../i18n/translation.keys.const';

export interface EnqueueResult {
  id: string;
  status: string;
  deduplicated: boolean;
}

/**
 * Orchestrates credit-note issuance: validates idempotency, persists in the
 * PENDING state and enqueues the job. The provider call happens in the
 * processor. Frontera OO (Criterio 3.1); paralela a InvoiceService.
 */
@Injectable()
export class CreditNoteService {
  private readonly logger = new Logger(CreditNoteService.name);

  constructor(
    @Inject(CREDIT_NOTE_REPOSITORY_TOKEN)
    private readonly repo: ICreditNoteRepository,
    @InjectQueue(CREDIT_NOTE_ISSUE_QUEUE)
    private readonly queue: Queue<CreditNoteIssueJobData>,
    private readonly mapper: CreditNoteMapper,
    private readonly config: ConfigService,
    private readonly i18n: I18nService,
  ) {}

  /**
   * Enqueues the issuance. Idempotent by `idempotencyKey`: if a credit note
   * with that key already exists, returns the existing one without
   * re-enqueueing (deduplicated).
   */
  async enqueue(
    dto: CreateCreditNoteDto,
    idempotencyKey: string,
  ): Promise<EnqueueResult> {
    const existing = await this.repo.findByIdempotencyKey(idempotencyKey);
    if (existing) {
      this.logger.log(
        `Idempotencia: nota crédito ${existing.id} ya existe para la clave ${idempotencyKey}.`,
      );
      return {
        id: existing.id,
        status: existing.status,
        deduplicated: true,
      };
    }

    const provider =
      dto.provider ?? this.config.getOrThrow<string>('defaultProvider');

    const creditNote = await this.repo.create({
      tenantId: dto.tenantId,
      provider,
      idempotencyKey,
      referenceCode: dto.referenceCode,
      correctionConceptCode: dto.correctionConceptCode,
      customizationId: dto.customizationId,
      billNumber: dto.billNumber,
      requestPayload: dto as unknown as Prisma.InputJsonValue,
      callbackUrl: dto.callbackUrl,
    });

    await this.repo.addEvent(creditNote.id, 'ENQUEUED');
    await this.queue.add(
      'issue',
      { creditNoteId: creditNote.id },
      {
        jobId: creditNote.id,
        attempts: 5,
        backoff: { type: 'exponential', delay: 3000 },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );

    this.logger.log(
      `Nota crédito ${creditNote.id} (${dto.referenceCode}) encolada para ${provider}.`,
    );
    return {
      id: creditNote.id,
      status: creditNote.status,
      deduplicated: false,
    };
  }

  async findById(id: string): Promise<CreditNoteResponseDto> {
    const creditNote = await this.getOrThrow(id);
    return this.mapper.toResponse(creditNote);
  }

  async list(limit: number, cursor?: string): Promise<CreditNoteResponseDto[]> {
    const creditNotes = await this.repo.list(limit, cursor);
    const responses: CreditNoteResponseDto[] = [];
    for (const creditNote of creditNotes) {
      responses.push(this.mapper.toResponse(creditNote));
    }
    return responses;
  }

  private async getOrThrow(id: string): Promise<CreditNote> {
    const creditNote = await this.repo.findById(id);
    if (!creditNote) {
      throw new NotFoundException(
        this.i18n.translate(TRANSLATION_KEYS.CREDIT_NOTES.ERRORS.NOT_FOUND),
      );
    }
    return creditNote;
  }
}
