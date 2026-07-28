import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { CreditNoteController } from './credit-note.controller';
import { CreditNoteService } from './credit-note.service';
import { CreditNoteRepository } from './credit-note.repository';
import { CreditNoteMapper } from './credit-note.mapper';
import { CreditNoteIssueProcessor } from './processors/credit-note-issue.processor';
import { CREDIT_NOTE_REPOSITORY_TOKEN } from '../types/tokens/injection.tokens';
import { CREDIT_NOTE_ISSUE_QUEUE } from './queue/credit-note-queue.constants';
import { ProvidersModule } from '../providers/providers.module';
import { ObserversModule } from '../observers/observers.module';

/**
 * Credit-note issuance use case. Pipeline asíncrono paralelo al de facturas:
 * registra su propia cola BullMQ, controller, service, repositorio (por token),
 * mapper y processor. Reúsa el álgebra de proveedores (ProvidersModule), el
 * Observer (ObserversModule) y el Callback (@Global).
 */
@Module({
  imports: [
    BullModule.registerQueue({ name: CREDIT_NOTE_ISSUE_QUEUE }),
    ProvidersModule,
    ObserversModule,
  ],
  controllers: [CreditNoteController],
  providers: [
    CreditNoteService,
    CreditNoteMapper,
    CreditNoteIssueProcessor,
    { provide: CREDIT_NOTE_REPOSITORY_TOKEN, useClass: CreditNoteRepository },
  ],
})
export class CreditNoteModule {}
