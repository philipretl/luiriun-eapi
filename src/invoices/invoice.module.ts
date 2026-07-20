import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { InvoiceController } from './invoice.controller';
import { InvoiceService } from './invoice.service';
import { InvoiceRepository } from './invoice.repository';
import { InvoiceMapper } from './invoice.mapper';
import { InvoiceIssueProcessor } from './processors/invoice-issue.processor';
import { INVOICE_REPOSITORY_TOKEN } from '../types/tokens/injection.tokens';
import { INVOICE_ISSUE_QUEUE } from './queue/invoice-queue.constants';
import { ProvidersModule } from '../providers/providers.module';
import { ObserversModule } from '../observers/observers.module';

/**
 * Invoice issuance use case (Phase 3).
 * Registers the BullMQ queue, the controller, the service, the repository (by
 * token), the mapper and the processor (worker).
 */
@Module({
  imports: [
    BullModule.registerQueue({ name: INVOICE_ISSUE_QUEUE }),
    ProvidersModule,
    ObserversModule,
  ],
  controllers: [InvoiceController],
  providers: [
    InvoiceService,
    InvoiceMapper,
    InvoiceIssueProcessor,
    { provide: INVOICE_REPOSITORY_TOKEN, useClass: InvoiceRepository },
  ],
})
export class InvoiceModule {}
