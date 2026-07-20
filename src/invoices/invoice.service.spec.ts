import { NotFoundException } from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';

describe('InvoiceService', () => {
  const repo = {
    findByIdempotencyKey: jest.fn(),
    create: jest.fn(),
    addEvent: jest.fn(),
    findById: jest.fn(),
    list: jest.fn(),
  };
  const queue = { add: jest.fn() };
  const mapper = { toResponse: jest.fn((i) => ({ id: i.id })) };
  const config = { getOrThrow: jest.fn().mockReturnValue('factus') };
  const i18n = { translate: jest.fn() };

  const service = new InvoiceService(
    repo as never,
    queue as never,
    mapper as never,
    config as never,
    i18n as never,
  );

  const dto: CreateInvoiceDto = {
    tenantId: 't1',
    referenceCode: 'SALE-001',
    numberingRangeId: 8,
    customer: { identification: '123' },
    items: [{ codeReference: 'P1', name: 'x', quantity: 1, price: 100 }],
  };

  beforeEach(() => jest.clearAllMocks());

  it('creates a PENDING invoice and enqueues a job', async () => {
    repo.findByIdempotencyKey.mockResolvedValue(null);
    repo.create.mockResolvedValue({ id: 'inv-1', status: 'PENDING' });

    const res = await service.enqueue(dto, 'key-1');

    expect(res).toEqual({
      id: 'inv-1',
      status: 'PENDING',
      deduplicated: false,
    });
    expect(repo.create).toHaveBeenCalledTimes(1);
    expect(queue.add).toHaveBeenCalledWith(
      'issue',
      { invoiceId: 'inv-1' },
      expect.objectContaining({ jobId: 'inv-1', attempts: 5 }),
    );
  });

  it('is idempotent: returns existing invoice without enqueuing', async () => {
    repo.findByIdempotencyKey.mockResolvedValue({
      id: 'inv-existing',
      status: 'ISSUED',
    });

    const res = await service.enqueue(dto, 'key-1');

    expect(res).toEqual({
      id: 'inv-existing',
      status: 'ISSUED',
      deduplicated: true,
    });
    expect(repo.create).not.toHaveBeenCalled();
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('throws NotFound when the invoice does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.findById('nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
