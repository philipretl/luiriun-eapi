import { Logger } from '@nestjs/common';
import { MailerService } from '../../email/mailer.service';
import { NamedReaction } from '../invoice-observer.interface';
import { CustomerInvoiceEmail } from './invoice-email';

/**
 * Reacción (M4) que envía el correo de factura procesada al CLIENTE (comprador).
 * Fábrica: recibe el `MailerService` y devuelve una `NamedReaction` (función +
 * nombre), sin andamiaje de clase `@Injectable`.
 */
const logger = new Logger('customer-invoice-email');

export const customerInvoiceEmailReaction = (
  mailer: MailerService,
): NamedReaction => ({
  name: 'customer-invoice-email',
  react: async (event) => {
    if (!event.customer.email) {
      logger.warn(
        `Factura ${event.referenceCode}: el cliente no tiene email; se omite el correo.`,
      );
      return;
    }
    const { subject, html } = new CustomerInvoiceEmail(event).render();
    await mailer.send({ to: event.customer.email, subject, html });
  },
});
