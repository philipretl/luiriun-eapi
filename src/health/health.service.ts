import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'nestjs-prisma';
import { InvoiceProviderContext } from '../providers/provider.context';
import { InvoiceEventsSubject } from '../observers/invoice-events.subject';

export interface HealthReport {
  status: 'ok' | 'degraded';
  service: string;
  timestamp: string;
  checks: {
    database: 'up' | 'down';
  };
  activeProvider: string;
  providers: string[];
  observers: string[];
}

/**
 * Readiness/liveness. Verifies the database connection and exposes the
 * registered invoicing providers and observers.
 */
@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly providerContext: InvoiceProviderContext,
    private readonly invoiceEvents: InvoiceEventsSubject,
  ) {}

  async check(): Promise<HealthReport> {
    let database: 'up' | 'down' = 'up';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'down';
    }

    return {
      status: database === 'up' ? 'ok' : 'degraded',
      service: 'luriun-einvoicing',
      timestamp: new Date().toISOString(),
      checks: { database },
      activeProvider: this.config.getOrThrow<string>('defaultProvider'),
      providers: this.providerContext.available(),
      observers: this.invoiceEvents.registered(),
    };
  }
}
