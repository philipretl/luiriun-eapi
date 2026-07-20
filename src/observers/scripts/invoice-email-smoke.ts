/**
 * Manual smoke test of the Observer pattern + Mailpit.
 *
 * Boots a standalone Nest context, builds an "invoice processed" event and
 * emits it through the InvoiceEventsSubject. The two observers send their
 * emails (customer and seller) to the configured SMTP.
 *
 * Usage (with Mailpit running):
 *   docker compose up -d mailpit
 *   pnpm mail:smoke
 *   # open http://localhost:8025 and you will see 2 emails.
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { InvoiceEventsSubject } from '../invoice-events.subject';
import { InvoiceProcessedEvent } from '../invoice-observer.interface';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'warn', 'error'],
  });

  const subject = app.get(InvoiceEventsSubject);

  const event: InvoiceProcessedEvent = {
    invoiceId: 'demo-' + Math.floor(Date.now() / 1000),
    referenceCode: 'SALE-DEMO-001',
    provider: 'factus',
    status: 'ISSUED',
    providerBillNumber: 'SETP990000001',
    cufe: 'a1b2c3d4e5f6demo',
    publicUrl: 'https://api-sandbox.factus.com.co/bills/SETP990000001',
    total: 119000,
    customer: { name: 'Ana Compradora', email: 'cliente@demo.test' },
    seller: { name: 'Beto Vendedor', email: 'vendedor@demo.test' },
    processedAt: new Date().toISOString(),
  };

  await subject.notifyProcessed(event);

  console.log(
    '\n✅ Event emitted. Check Mailpit at http://localhost:8025 (2 emails).',
  );
  await app.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
