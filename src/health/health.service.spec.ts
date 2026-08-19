import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'nestjs-prisma';
import { HealthService } from './health.service';
import { InvoiceProviderContext } from '../providers/provider.context';
import { InvoiceEventsSubject } from '../observers/invoice-events.subject';

describe('HealthService', () => {
  const prismaMock = { $queryRaw: jest.fn() };
  const configMock = { getOrThrow: jest.fn().mockReturnValue('factus') };
  const contextMock = { available: jest.fn().mockReturnValue(['factus']) };
  const subjectMock = {
    registered: jest
      .fn()
      .mockReturnValue(['customer-invoice-email', 'seller-invoice-email']),
  };

  let service: HealthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        HealthService,
        { provide: ConfigService, useValue: configMock },
        { provide: PrismaService, useValue: prismaMock },
        { provide: InvoiceProviderContext, useValue: contextMock },
        { provide: InvoiceEventsSubject, useValue: subjectMock },
      ],
    }).compile();
    service = moduleRef.get(HealthService);
  });

  it('reports ok when the database is reachable', async () => {
    prismaMock.$queryRaw.mockResolvedValueOnce([{ '1': 1 }]);
    const report = await service.check();
    expect(report.status).toBe('ok');
    expect(report.checks.database).toBe('up');
    expect(report.activeProvider).toBe('factus');
    expect(report.providers).toEqual(['factus']);
    expect(report.observers).toEqual([
      'customer-invoice-email',
      'seller-invoice-email',
    ]);
  });

  it('reports degraded when the database is down', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(new Error('no db'));
    const report = await service.check();
    expect(report.status).toBe('degraded');
    expect(report.checks.database).toBe('down');
    expect(report.activeProvider).toBe('factus');
  });
});
