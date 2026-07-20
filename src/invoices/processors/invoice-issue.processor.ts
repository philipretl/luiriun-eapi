import { Inject, Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Invoice, InvoiceStatus, Prisma } from '@prisma/client';
import { IInvoiceRepository } from '../invoice.repository.interface';
import { INVOICE_REPOSITORY_TOKEN } from '../../types/tokens/injection.tokens';
import { InvoiceProviderContext } from '../../providers/provider.context';
import { CanonicalInvoice } from '../../providers/provider.interface';
import { InvoiceEventsSubject } from '../../observers/invoice-events.subject';
import { CallbackService } from '../../callbacks/callback.service';
import { CreateInvoiceDto } from '../dto/create-invoice.dto';
import {
  INVOICE_ISSUE_QUEUE,
  InvoiceIssueJobData,
} from '../queue/invoice-queue.constants';

/**
 * BullMQ worker that processes the issuance of an invoice:
 *  provider.issueInvoice → persist result → notify Observer → callback.
 * On error it retries (job backoff); on the last attempt it marks FAILED
 * and notifies the failure to observers and callback.
 */
@Processor(INVOICE_ISSUE_QUEUE, { concurrency: 5 })
export class InvoiceIssueProcessor extends WorkerHost {
  private readonly logger = new Logger(InvoiceIssueProcessor.name);

  constructor(
    @Inject(INVOICE_REPOSITORY_TOKEN)
    private readonly repo: IInvoiceRepository,
    private readonly providers: InvoiceProviderContext,
    private readonly invoiceEvents: InvoiceEventsSubject,
    private readonly callbacks: CallbackService,
  ) {
    super();
  }

  async process(job: Job<InvoiceIssueJobData>): Promise<void> {
    const invoice = await this.repo.findById(job.data.invoiceId);
    if (!invoice) {
      this.logger.warn(`Factura ${job.data.invoiceId} no encontrada; skip.`);
      return;
    }

    await this.repo.setStatus(invoice.id, InvoiceStatus.PROCESSING);
    await this.repo.incrementAttempts(invoice.id);

    const dto = invoice.requestPayload as unknown as CreateInvoiceDto;

    try {
      const provider = this.providers.resolve(invoice.provider);
      await this.repo.addEvent(invoice.id, 'PROVIDER_CALLED', {
        provider: invoice.provider,
      });

      const result = await provider.issueInvoice(this.toCanonical(dto));

      const saved = await this.repo.saveResult(invoice.id, {
        status: InvoiceStatus.ISSUED,
        providerBillNumber: result.providerBillNumber,
        cufe: result.cufe,
        qrUrl: result.qrUrl,
        publicUrl: result.publicUrl,
        pdfUrl: result.pdfUrl,
        xmlUrl: result.xmlUrl,
        providerRawResponse: result.raw as Prisma.InputJsonValue,
        issuedAt: new Date(),
      });
      await this.repo.addEvent(invoice.id, 'ISSUED');
      this.logger.log(
        `Factura ${invoice.id} emitida: ${result.providerBillNumber ?? '—'}`,
      );

      await this.emitProcessed(saved, dto, 'ISSUED');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const isLastAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
      this.logger.error(
        `Factura ${invoice.id} falló (intento ${job.attemptsMade + 1}): ${message}`,
      );
      await this.repo.addEvent(invoice.id, 'RETRY', { message });

      // Persist the latest error on every attempt (visible via GET /invoices/:id
      // without waiting for the retries to be exhausted). On the last attempt it marks FAILED.
      const saved = await this.repo.saveResult(invoice.id, {
        status: isLastAttempt ? InvoiceStatus.FAILED : InvoiceStatus.PROCESSING,
        errorMessage: message,
      });

      if (isLastAttempt) {
        await this.repo.addEvent(invoice.id, 'FAILED');
        await this.emitProcessed(saved, dto, 'FAILED');
      }
      throw err; // let BullMQ retry until attempts are exhausted
    }
  }

  private toCanonical(dto: CreateInvoiceDto): CanonicalInvoice {
    return {
      tenantId: dto.tenantId,
      referenceCode: dto.referenceCode,
      document: dto.document,
      numberingRangeId: dto.numberingRangeId,
      operationType: dto.operationType,
      sendEmail: dto.sendEmail,
      observation: dto.observation,
      paymentDetails: dto.paymentDetails?.map((p) => ({
        paymentForm: p.paymentForm,
        paymentMethodCode: p.paymentMethodCode,
        referenceCode: p.referenceCode,
        amount: p.amount,
        dueDate: p.dueDate,
      })),
      customer: {
        identificationDocumentCode: dto.customer.identificationDocumentCode,
        identification: dto.customer.identification,
        dv: dto.customer.dv,
        names: dto.customer.names,
        company: dto.customer.company,
        tradeName: dto.customer.tradeName,
        email: dto.customer.email,
        phone: dto.customer.phone,
        address: dto.customer.address,
        legalOrganizationCode: dto.customer.legalOrganizationCode,
        tributeCode: dto.customer.tributeCode,
        countryCode: dto.customer.countryCode,
        municipalityCode: dto.customer.municipalityCode,
      },
      items: dto.items.map((i) => ({
        codeReference: i.codeReference,
        name: i.name,
        quantity: i.quantity,
        price: i.price,
        discountRate: i.discountRate,
        unitMeasureCode: i.unitMeasureCode,
        standardCode: i.standardCode,
        taxes: i.taxes,
      })),
    };
  }

  /** Triggers the Observer pattern + the signed callback. */
  private async emitProcessed(
    invoice: Invoice,
    dto: CreateInvoiceDto,
    status: 'ISSUED' | 'FAILED',
  ): Promise<void> {
    await this.invoiceEvents.notifyProcessed({
      invoiceId: invoice.id,
      referenceCode: invoice.referenceCode,
      provider: invoice.provider,
      status,
      providerBillNumber: invoice.providerBillNumber ?? undefined,
      cufe: invoice.cufe ?? undefined,
      publicUrl: invoice.publicUrl ?? undefined,
      pdfUrl: invoice.pdfUrl ?? undefined,
      total: dto.total,
      errorMessage: invoice.errorMessage ?? undefined,
      customer: { name: dto.customer.names, email: dto.customer.email },
      seller: { name: dto.seller?.name, email: dto.seller?.email },
      processedAt: new Date().toISOString(),
    });

    if (invoice.callbackUrl) {
      const ok = await this.callbacks.notify(invoice.callbackUrl, {
        invoiceId: invoice.id,
        referenceCode: invoice.referenceCode,
        status,
        provider: invoice.provider,
        providerBillNumber: invoice.providerBillNumber,
        cufe: invoice.cufe,
        publicUrl: invoice.publicUrl,
        pdfUrl: invoice.pdfUrl,
        errorMessage: invoice.errorMessage,
      });
      await this.repo.addEvent(invoice.id, 'CALLBACK_SENT', { ok });
    }
  }
}
