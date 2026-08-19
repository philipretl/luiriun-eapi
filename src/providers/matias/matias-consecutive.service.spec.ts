import { PrismaService } from 'nestjs-prisma';
import { MatiasConsecutiveService } from './matias-consecutive.service';

describe('MatiasConsecutiveService', () => {
  const buildPrisma = (updatedCurrent: number) => {
    const upsert = jest.fn().mockResolvedValue(undefined);
    const update = jest.fn().mockResolvedValue({ current: updatedCurrent });
    const tx = { matiasConsecutive: { upsert, update } };
    const prisma = {
      $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
    } as unknown as PrismaService;
    return { prisma, upsert, update };
  };

  it('creates the row at startAt-1 and returns the incremented number', async () => {
    const { prisma, upsert, update } = buildPrisma(5);
    const service = new MatiasConsecutiveService(prisma);

    const next = await service.next('t1', 'invoice', 'FEV', 5);

    expect(next).toBe(5);
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ current: 4 }),
        update: {},
      }),
    );
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { current: { increment: 1 } } }),
    );
  });

  it('clamps the seed to 0 when startAt is 0', async () => {
    const { prisma, upsert } = buildPrisma(1);
    const service = new MatiasConsecutiveService(prisma);

    await service.next('t1', 'credit_note', 'NC', 0);

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ current: 0 }),
      }),
    );
  });

  it('scopes the row by (tenant, documentType, prefix)', async () => {
    const { prisma, update } = buildPrisma(2);
    const service = new MatiasConsecutiveService(prisma);

    await service.next('tenant-x', 'invoice', 'FEV', 1);

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          tenantId_documentType_prefix: {
            tenantId: 'tenant-x',
            documentType: 'invoice',
            prefix: 'FEV',
          },
        },
      }),
    );
  });
});
