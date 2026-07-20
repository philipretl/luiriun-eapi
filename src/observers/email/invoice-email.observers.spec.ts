import { CustomerInvoiceEmailObserver } from './customer-invoice-email.observer';
import { SellerInvoiceEmailObserver } from './seller-invoice-email.observer';
import { MailerService } from '../../email/mailer.service';
import { InvoiceProcessedEvent } from '../invoice-observer.interface';

function baseEvent(
  overrides: Partial<InvoiceProcessedEvent> = {},
): InvoiceProcessedEvent {
  return {
    invoiceId: 'inv-1',
    referenceCode: 'SALE-001',
    provider: 'factus',
    status: 'ISSUED',
    providerBillNumber: 'SETP990000001',
    total: 119000,
    customer: { name: 'Ana', email: 'ana@example.com' },
    seller: { name: 'Beto', email: 'beto@example.com' },
    processedAt: new Date(0).toISOString(),
    ...overrides,
  };
}

describe('Invoice email observers', () => {
  const mailer = { send: jest.fn().mockResolvedValue(undefined) };
  const mailerService = mailer as unknown as MailerService;

  beforeEach(() => jest.clearAllMocks());

  describe('CustomerInvoiceEmailObserver', () => {
    it('emails the customer on ISSUED', async () => {
      const observer = new CustomerInvoiceEmailObserver(mailerService);
      await observer.onInvoiceProcessed(baseEvent());
      expect(mailer.send).toHaveBeenCalledTimes(1);
      const arg = mailer.send.mock.calls[0][0];
      expect(arg.to).toBe('ana@example.com');
      expect(arg.subject).toContain('SETP990000001');
    });

    it('skips when the customer has no email', async () => {
      const observer = new CustomerInvoiceEmailObserver(mailerService);
      await observer.onInvoiceProcessed(
        baseEvent({ customer: { name: 'Ana' } }),
      );
      expect(mailer.send).not.toHaveBeenCalled();
    });
  });

  describe('SellerInvoiceEmailObserver', () => {
    it('emails the seller on ISSUED', async () => {
      const observer = new SellerInvoiceEmailObserver(mailerService);
      await observer.onInvoiceProcessed(baseEvent());
      expect(mailer.send).toHaveBeenCalledTimes(1);
      expect(mailer.send.mock.calls[0][0].to).toBe('beto@example.com');
    });

    it('sends a failure notice to the seller on FAILED', async () => {
      const observer = new SellerInvoiceEmailObserver(mailerService);
      await observer.onInvoiceProcessed(
        baseEvent({ status: 'FAILED', errorMessage: 'Rango agotado' }),
      );
      const arg = mailer.send.mock.calls[0][0];
      expect(arg.subject).toContain('Falló');
      expect(arg.html).toContain('Rango agotado');
    });
  });
});
