import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  NamedReaction,
  InvoiceProcessedEvent,
} from './invoice-observer.interface';
import { INVOICE_OBSERVERS_TOKEN } from '../types/tokens/injection.tokens';

/**
 * Observable subject (Observer pattern reformulado con HOF, M4). Holds the list
 * of reactions injected by token and notifies them when an invoice is processed.
 *
 * Design:
 * - Isolated notification: reactions are invoked one by one in a loop, each
 *   wrapped in its own try/catch, so a reaction that fails does NOT prevent
 *   the others from receiving the event; its error is logged.
 * - The event trigger (the Phase 3 InvoiceProcessor) only calls
 *   `notifyProcessed(event)`; it does not know the concrete reactions.
 */
@Injectable()
export class InvoiceEventsSubject {
  private readonly logger = new Logger(InvoiceEventsSubject.name);

  constructor(
    @Inject(INVOICE_OBSERVERS_TOKEN)
    private readonly reactions: NamedReaction[],
  ) {}

  /** Registered reactions (for /health and diagnostics). */
  registered(): string[] {
    const names: string[] = [];
    for (const reaction of this.reactions) {
      names.push(reaction.name);
    }
    return names;
  }

  async notifyProcessed(event: InvoiceProcessedEvent): Promise<void> {
    if (this.reactions.length === 0) {
      this.logger.warn(
        `Factura ${event.referenceCode} procesada pero no hay observadores registrados.`,
      );
      return;
    }

    // Notificación aislada: una reacción que falle NO impide que las demás
    // reciban el evento; su error se registra y se continúa con la siguiente.
    for (const reaction of this.reactions) {
      try {
        await reaction.react(event);
      } catch (err) {
        this.logger.error(
          `Observador "${reaction.name}" falló al procesar la factura ${event.referenceCode}: ${String(err)}`,
        );
      }
    }
  }
}
