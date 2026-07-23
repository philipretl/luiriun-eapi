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
 * - Isolated notification: observers are invoked one by one in a loop, each
 *   wrapped in its own try/catch, so an observer that fails does NOT prevent
 *   the others from receiving the event; its error is logged.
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
    const names: string[] = [];
    for (const observer of this.observers) {
      names.push(observer.name);
    }
    return names;
  }

  async notifyProcessed(event: InvoiceProcessedEvent): Promise<void> {
    if (this.observers.length === 0) {
      this.logger.warn(
        `Factura ${event.referenceCode} procesada pero no hay observadores registrados.`,
      );
      return;
    }

    // Notificación aislada: un observador que falle NO impide que los demás
    // reciban el evento; su error se registra y se continúa con el siguiente.
    for (const observer of this.observers) {
      try {
        await observer.onInvoiceProcessed(event);
      } catch (err) {
        this.logger.error(
          `Observador "${observer.name}" falló al procesar la factura ${event.referenceCode}: ${String(err)}`,
        );
      }
    }
  }
}
