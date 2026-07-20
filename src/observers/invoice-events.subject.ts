import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  IInvoiceObserver,
  InvoiceProcessedEvent,
} from './invoice-observer.interface';
import { INVOICE_OBSERVERS_TOKEN } from '../types/tokens/injection.tokens';

/**
 * Observable subject (Observer pattern). Holds the list of observers injected
 * by token and notifies them when an invoice is processed.
 *
 * Design:
 * - Isolated notification: an observer that fails does NOT prevent the others
 *   from receiving the event (Promise.allSettled), and its error is logged.
 * - The event trigger (the Phase 3 InvoiceProcessor) only calls
 *   `notifyProcessed(event)`; it does not know the concrete observers.
 */
@Injectable()
export class InvoiceEventsSubject {
  private readonly logger = new Logger(InvoiceEventsSubject.name);

  constructor(
    @Inject(INVOICE_OBSERVERS_TOKEN)
    private readonly observers: IInvoiceObserver[],
  ) {}

  /** Registered observers (for /health and diagnostics). */
  registered(): string[] {
    return this.observers.map((o) => o.name);
  }

  async notifyProcessed(event: InvoiceProcessedEvent): Promise<void> {
    if (this.observers.length === 0) {
      this.logger.warn(
        `Factura ${event.referenceCode} procesada pero no hay observadores registrados.`,
      );
      return;
    }

    const results = await Promise.allSettled(
      this.observers.map((observer) => observer.onInvoiceProcessed(event)),
    );

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        this.logger.error(
          `Observador "${this.observers[index].name}" falló al procesar la factura ${event.referenceCode}: ${String(result.reason)}`,
        );
      }
    });
  }
}
