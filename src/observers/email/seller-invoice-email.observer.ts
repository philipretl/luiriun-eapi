import { Logger } from '@nestjs/common';
import { MailerService } from '../../email/mailer.service';
import { NamedReaction } from '../invoice-observer.interface';
import { SellerInvoiceEmail } from './invoice-email';

/**
 * Reacción (M4) que envía el correo de factura procesada al VENDEDOR. Fábrica:
 * recibe el `MailerService` y devuelve una `NamedReaction` (función + nombre).
 */
const logger = new Logger('seller-invoice-email');

export const sellerInvoiceEmailReaction = (
  mailer: MailerService,
): NamedReaction => ({
  name: 'seller-invoice-email',
  react: async (event) => {
    if (!event.seller.email) {
      logger.warn(
        `Factura ${event.referenceCode}: el vendedor no tiene email; se omite el correo.`,
      );
      return;
    }
    const { subject, html } = new SellerInvoiceEmail(event).render();
    await mailer.send({ to: event.seller.email, subject, html });
  },
});
