import { InvoiceEventsSubject } from './invoice-events.subject';
import {
  IInvoiceObserver,
  InvoiceProcessedEvent,
} from './invoice-observer.interface';

const event: InvoiceProcessedEvent = {
  invoiceId: 'inv-1',
  referenceCode: 'SALE-001',
  provider: 'factus',
  status: 'ISSUED',
  providerBillNumber: 'SETP990000001',
  customer: { name: 'Ana', email: 'ana@example.com' },
  seller: { name: 'Beto', email: 'beto@example.com' },
  processedAt: new Date(0).toISOString(),
};

describe('InvoiceEventsSubject (Observer)', () => {
  it('notifies every registered observer', async () => {
    const a: IInvoiceObserver = {
      name: 'a',
      onInvoiceProcessed: jest.fn().mockResolvedValue(undefined),
    };
    const b: IInvoiceObserver = {
      name: 'b',
      onInvoiceProcessed: jest.fn().mockResolvedValue(undefined),
    };
    const subject = new InvoiceEventsSubject([a, b]);

    await subject.notifyProcessed(event);

    expect(a.onInvoiceProcessed).toHaveBeenCalledWith(event);
    expect(b.onInvoiceProcessed).toHaveBeenCalledWith(event);
    expect(subject.registered()).toEqual(['a', 'b']);
  });

  it('isolates failures: one failing observer does not block the others', async () => {
    const failing: IInvoiceObserver = {
      name: 'failing',
      onInvoiceProcessed: jest.fn().mockRejectedValue(new Error('smtp down')),
    };
    const ok: IInvoiceObserver = {
      name: 'ok',
      onInvoiceProcessed: jest.fn().mockResolvedValue(undefined),
    };
    const subject = new InvoiceEventsSubject([failing, ok]);

    await expect(subject.notifyProcessed(event)).resolves.toBeUndefined();
    expect(ok.onInvoiceProcessed).toHaveBeenCalledTimes(1);
  });

  it('does nothing (no throw) when there are no observers', async () => {
    const subject = new InvoiceEventsSubject([]);
    await expect(subject.notifyProcessed(event)).resolves.toBeUndefined();
  });
});
