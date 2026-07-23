import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '../../email/mailer.service';
import {
  IInvoiceObserver,
  InvoiceProcessedEvent,
} from '../invoice-observer.interface';
import { CustomerInvoiceEmail } from './invoice-email';

/**
 * Observer that sends the processed-invoice email to the CUSTOMER (buyer).
 */
@Injectable()
export class CustomerInvoiceEmailObserver implements IInvoiceObserver {
  readonly name = 'customer-invoice-email';
  private readonly logger = new Logger(CustomerInvoiceEmailObserver.name);

  constructor(private readonly mailer: MailerService) {}

  async onInvoiceProcessed(event: InvoiceProcessedEvent): Promise<void> {
    if (!event.customer.email) {
      this.logger.warn(
        `Factura ${event.referenceCode}: el cliente no tiene email; se omite el correo.`,
      );
      return;
    }
    const { subject, html } = new CustomerInvoiceEmail(event).render();
    await this.mailer.send({ to: event.customer.email, subject, html });
  }
}
