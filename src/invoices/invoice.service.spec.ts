import { ConflictException, NotFoundException } from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { ProviderRequestError } from '../providers/provider.errors';

describe('InvoiceService', () => {
  const repo = {
    findByIdempotencyKey: jest.fn(),
    create: jest.fn(),
    addEvent: jest.fn(),
    findById: jest.fn(),
    list: jest.fn(),
    setStatus: jest.fn(),
  };
  const queue = { add: jest.fn() };
  const mapper = { toResponse: jest.fn((i) => ({ id: i.id })) };
  const config = { getOrThrow: jest.fn().mockReturnValue('factus') };
  const i18n = { translate: jest.fn() };
  // Álgebra de capacidades: la operación deleteInvoice compone del(deletePath(ref)).
  const del = jest.fn();
  const providers = {
    resolve: jest.fn(() => ({
      key: 'factus',
      del,
      deletePath: (ref: string) => `/v2/bills/destroy/reference/${ref}`,
    })),
  };

  const service = new InvoiceService(
    repo as never,
    queue as never,
    mapper as never,
    config as never,
    i18n as never,
    providers as never,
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

  it('deletes a pending invoice at the provider and marks it CANCELLED', async () => {
    repo.findById.mockResolvedValue({
      id: 'inv-1',
      status: 'FAILED',
      provider: 'factus',
      referenceCode: 'SALE-001',
    });
    repo.setStatus.mockResolvedValue({ id: 'inv-1', status: 'CANCELLED' });

    const res = await service.delete('inv-1');

    expect(providers.resolve).toHaveBeenCalledWith('factus');
    expect(del).toHaveBeenCalledWith(
      '/v2/bills/destroy/reference/SALE-001',
    );
    expect(repo.setStatus).toHaveBeenCalledWith('inv-1', 'CANCELLED');
    expect(repo.addEvent).toHaveBeenCalledWith('inv-1', 'CANCELLED');
    expect(res).toEqual({ id: 'inv-1' });
  });

  it('refuses to delete a DIAN-validated (ISSUED) invoice', async () => {
    repo.findById.mockResolvedValue({
      id: 'inv-2',
      status: 'ISSUED',
      provider: 'factus',
      referenceCode: 'SALE-002',
    });

    await expect(service.delete('inv-2')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(del).not.toHaveBeenCalled();
    expect(repo.setStatus).not.toHaveBeenCalled();
  });

  it('treats a provider 404 as idempotent and still cancels locally', async () => {
    repo.findById.mockResolvedValue({
      id: 'inv-3',
      status: 'FAILED',
      provider: 'factus',
      referenceCode: 'SALE-003',
    });
    repo.setStatus.mockResolvedValue({ id: 'inv-3', status: 'CANCELLED' });
    del.mockRejectedValueOnce(
      new ProviderRequestError('Factus respondió 404: {...}', 404),
    );

    const res = await service.delete('inv-3');

    expect(repo.setStatus).toHaveBeenCalledWith('inv-3', 'CANCELLED');
    expect(res).toEqual({ id: 'inv-3' });
  });

  it('surfaces the provider status for non-404 provider errors', async () => {
    repo.findById.mockResolvedValue({
      id: 'inv-4',
      status: 'FAILED',
      provider: 'factus',
      referenceCode: 'SALE-004',
    });
    del.mockRejectedValueOnce(
      new ProviderRequestError('Factus respondió 409: {...}', 409),
    );

    await expect(service.delete('inv-4')).rejects.toMatchObject({
      status: 409,
    });
    expect(repo.setStatus).not.toHaveBeenCalled();
  });
});
