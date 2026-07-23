import { Module } from '@nestjs/common';
import { InvoiceEventsSubject } from './invoice-events.subject';
import { sellerInvoiceEmailReaction } from './email/seller-invoice-email.observer';
import { NamedReaction } from './invoice-observer.interface';
import { INVOICE_OBSERVERS_TOKEN } from '../types/tokens/injection.tokens';
import { MailerService } from '../email/mailer.service';

/**
 * Registers the observable subject and its reactions (Observer pattern con HOF).
 *
 * The reaction array is injected via INVOICE_OBSERVERS_TOKEN. To add a new
 * reaction to "invoice processed" (e.g. a webhook or metrics), create a
 * `NamedReaction` factory and add it to the array below.
 *
 * EmailModule is @Global, so MailerService is available here.
 *
 * Nota: la reacción al CLIENTE (`customerInvoiceEmailReaction`) queda disponible
 * pero NO se registra: el correo al cliente lo envía Factus (send_email: true,
 * con PDF/XML oficial). Para enviarlo propio (branding), poner send_email:false
 * y añadir `customerInvoiceEmailReaction(mailer)` al array.
 */
@Module({
  providers: [
    {
      provide: INVOICE_OBSERVERS_TOKEN,
      useFactory: (mailer: MailerService): NamedReaction[] => [
        sellerInvoiceEmailReaction(mailer),
      ],
      inject: [MailerService],
    },
    InvoiceEventsSubject,
  ],
  exports: [InvoiceEventsSubject],
})
export class ObserversModule {}
