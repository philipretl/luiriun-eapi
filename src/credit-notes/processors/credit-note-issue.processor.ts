import { Inject, Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { CreditNote, InvoiceStatus, Prisma } from '@prisma/client';
import { ICreditNoteRepository } from '../credit-note.repository.interface';
import { CREDIT_NOTE_REPOSITORY_TOKEN } from '../../types/tokens/injection.tokens';
import { InvoiceProviderContext } from '../../providers/provider.context';
import { issueCreditNote } from '../../providers/provider.operations';
import { CreditNote as DomainCreditNote } from '../../providers/domain/credit-note.entity';
import { InvoiceEventsSubject } from '../../observers/invoice-events.subject';
import { CallbackService } from '../../callbacks/callback.service';
import { CreateCreditNoteDto } from '../dto/create-credit-note.dto';
import {
  CREDIT_NOTE_ISSUE_QUEUE,
  CreditNoteIssueJobData,
} from '../queue/credit-note-queue.constants';

/**
 * BullMQ worker that processes the issuance of a credit note:
 *  issueCreditNote → persist result → notify Observer → callback.
 * On error it retries (job backoff); on the last attempt it marks FAILED and
 * notifies the failure. Reúsa el Observer (InvoiceEventsSubject) y el Callback
 * (@Global): solo cambia la operación de dominio invocada.
 */
@Processor(CREDIT_NOTE_ISSUE_QUEUE, { concurrency: 5 })
export class CreditNoteIssueProcessor extends WorkerHost {
  private readonly logger = new Logger(CreditNoteIssueProcessor.name);

  constructor(
    @Inject(CREDIT_NOTE_REPOSITORY_TOKEN)
    private readonly repo: ICreditNoteRepository,
    private readonly providers: InvoiceProviderContext,
    private readonly invoiceEvents: InvoiceEventsSubject,
    private readonly callbacks: CallbackService,
  ) {
    super();
  }

  async process(job: Job<CreditNoteIssueJobData>): Promise<void> {
    const creditNote = await this.repo.findById(job.data.creditNoteId);
    if (!creditNote) {
      this.logger.warn(
        `Nota crédito ${job.data.creditNoteId} no encontrada; skip.`,
      );
      return;
    }

    await this.repo.setStatus(creditNote.id, InvoiceStatus.PROCESSING);
    await this.repo.incrementAttempts(creditNote.id);

    const dto = creditNote.requestPayload as unknown as CreateCreditNoteDto;

    try {
      const provider = this.providers.resolve(creditNote.provider);
      await this.repo.addEvent(creditNote.id, 'PROVIDER_CALLED', {
        provider: creditNote.provider,
      });

      const result = await issueCreditNote(
        provider,
        DomainCreditNote.fromDto(dto),
      );

      const saved = await this.repo.saveResult(creditNote.id, {
        status: InvoiceStatus.ISSUED,
        providerCreditNoteNumber: result.creditNoteNumber,
        cude: result.cude,
        qrUrl: result.qrUrl,
        publicUrl: result.publicUrl,
        pdfUrl: result.pdfUrl,
        xmlUrl: result.xmlUrl,
        providerRawResponse: result.raw as Prisma.InputJsonValue,
        issuedAt: new Date(),
      });
      await this.repo.addEvent(creditNote.id, 'ISSUED');
      this.logger.log(
        `Nota crédito ${creditNote.id} emitida: ${result.creditNoteNumber ?? '—'}`,
      );

      await this.emitProcessed(saved, dto, 'ISSUED');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const isLastAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
      this.logger.error(
        `Nota crédito ${creditNote.id} falló (intento ${job.attemptsMade + 1}): ${message}`,
      );
      await this.repo.addEvent(creditNote.id, 'RETRY', { message });

      const saved = await this.repo.saveResult(creditNote.id, {
        status: isLastAttempt ? InvoiceStatus.FAILED : InvoiceStatus.PROCESSING,
        errorMessage: message,
      });

      if (isLastAttempt) {
        await this.repo.addEvent(creditNote.id, 'FAILED');
        await this.emitProcessed(saved, dto, 'FAILED');
      }
      throw err; // let BullMQ retry until attempts are exhausted
    }
  }

  /** Triggers the Observer pattern + the signed callback (reutilizados). */
  private async emitProcessed(
    creditNote: CreditNote,
    dto: CreateCreditNoteDto,
    status: 'ISSUED' | 'FAILED',
  ): Promise<void> {
    await this.invoiceEvents.notifyProcessed({
      invoiceId: creditNote.id,
      referenceCode: creditNote.referenceCode,
      provider: creditNote.provider,
      status,
      providerBillNumber: creditNote.providerCreditNoteNumber ?? undefined,
      cufe: creditNote.cude ?? undefined,
      publicUrl: creditNote.publicUrl ?? undefined,
      pdfUrl: creditNote.pdfUrl ?? undefined,
      total: dto.total,
      errorMessage: creditNote.errorMessage ?? undefined,
      customer: { name: dto.customer?.names, email: dto.customer?.email },
      seller: { name: dto.seller?.name, email: dto.seller?.email },
      processedAt: new Date().toISOString(),
    });

    if (creditNote.callbackUrl) {
      const ok = await this.callbacks.notify(creditNote.callbackUrl, {
        invoiceId: creditNote.id,
        referenceCode: creditNote.referenceCode,
        status,
        provider: creditNote.provider,
        providerBillNumber: creditNote.providerCreditNoteNumber,
        cufe: creditNote.cude,
        publicUrl: creditNote.publicUrl,
        pdfUrl: creditNote.pdfUrl,
        errorMessage: creditNote.errorMessage,
      });
      await this.repo.addEvent(creditNote.id, 'CALLBACK_SENT', { ok });
    }
  }
}
