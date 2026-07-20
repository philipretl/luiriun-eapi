import { Module } from '@nestjs/common';
import { InvoiceEventsSubject } from './invoice-events.subject';
import { CustomerInvoiceEmailObserver } from './email/customer-invoice-email.observer';
import { SellerInvoiceEmailObserver } from './email/seller-invoice-email.observer';
import { IInvoiceObserver } from './invoice-observer.interface';
import { INVOICE_OBSERVERS_TOKEN } from '../types/tokens/injection.tokens';

/**
 * Registers the observable subject and its observers (Observer pattern).
 *
 * The observer array is injected via INVOICE_OBSERVERS_TOKEN. To add a new
 * reaction to "invoice processed" (e.g. a webhook or metrics), just create an
 * IInvoiceObserver class and add it to the factory below.
 *
 * EmailModule is @Global, so MailerService is available here.
 */
@Module({
  providers: [
    // CustomerInvoiceEmailObserver stays available but is NOT registered: the
    // email to the CUSTOMER is sent by Factus (send_email: true, with official PDF/XML).
    // To send it yourself (own branding), set send_email:false and add it to the array.
    CustomerInvoiceEmailObserver,
    SellerInvoiceEmailObserver,
    {
      provide: INVOICE_OBSERVERS_TOKEN,
      useFactory: (seller: SellerInvoiceEmailObserver): IInvoiceObserver[] => [
        seller,
      ],
      inject: [SellerInvoiceEmailObserver],
    },
    InvoiceEventsSubject,
  ],
  exports: [InvoiceEventsSubject],
})
export class ObserversModule {}
