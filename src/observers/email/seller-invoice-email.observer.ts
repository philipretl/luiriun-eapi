import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '../../email/mailer.service';
import {
  IInvoiceObserver,
  InvoiceProcessedEvent,
} from '../invoice-observer.interface';
import { SellerInvoiceEmail } from './invoice-email';

/**
 * Observer that sends the processed-invoice email to the SELLER.
 */
@Injectable()
export class SellerInvoiceEmailObserver implements IInvoiceObserver {
  readonly name = 'seller-invoice-email';
  private readonly logger = new Logger(SellerInvoiceEmailObserver.name);

  constructor(private readonly mailer: MailerService) {}

  async onInvoiceProcessed(event: InvoiceProcessedEvent): Promise<void> {
    if (!event.seller.email) {
      this.logger.warn(
        `Factura ${event.referenceCode}: el vendedor no tiene email; se omite el correo.`,
      );
      return;
    }
    const { subject, html } = new SellerInvoiceEmail(event).render();
    await this.mailer.send({ to: event.seller.email, subject, html });
  }
}
