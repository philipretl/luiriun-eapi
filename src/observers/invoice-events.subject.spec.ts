import { InvoiceEventsSubject } from './invoice-events.subject';
import {
  NamedReaction,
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
  it('notifies every registered reaction', async () => {
    const a: NamedReaction = {
      name: 'a',
      react: jest.fn().mockResolvedValue(undefined),
    };
    const b: NamedReaction = {
      name: 'b',
      react: jest.fn().mockResolvedValue(undefined),
    };
    const subject = new InvoiceEventsSubject([a, b]);

    await subject.notifyProcessed(event);

    expect(a.react).toHaveBeenCalledWith(event);
    expect(b.react).toHaveBeenCalledWith(event);
    expect(subject.registered()).toEqual(['a', 'b']);
  });

  it('isolates failures: one failing reaction does not block the others', async () => {
    const failing: NamedReaction = {
      name: 'failing',
      react: jest.fn().mockRejectedValue(new Error('smtp down')),
    };
    const ok: NamedReaction = {
      name: 'ok',
      react: jest.fn().mockResolvedValue(undefined),
    };
    const subject = new InvoiceEventsSubject([failing, ok]);

    await expect(subject.notifyProcessed(event)).resolves.toBeUndefined();
    expect(ok.react).toHaveBeenCalledTimes(1);
  });

  it('does nothing (no throw) when there are no observers', async () => {
    const subject = new InvoiceEventsSubject([]);
    await expect(subject.notifyProcessed(event)).resolves.toBeUndefined();
  });
});
