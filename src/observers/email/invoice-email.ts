import { InvoiceProcessedEvent } from '../invoice-observer.interface';

export interface RenderedEmail {
  subject: string;
  html: string;
}

/**
 * Correo de "factura procesada" (patrón *template method*). La clase base
 * encapsula el evento y ofrece los helpers de presentación comunes (layout,
 * formateo de moneda, fila de tabla); cada subclase implementa el `render()`
 * concreto (asunto + cuerpo) para su destinatario. En producción se podría
 * migrar a Handlebars/MJML; aquí el HTML embebido es suficiente.
 */
export abstract class InvoiceEmail {
  protected readonly event: InvoiceProcessedEvent;

  constructor(event: InvoiceProcessedEvent) {
    this.event = event;
  }

  /** Produce el asunto y el HTML del correo. */
  abstract render(): RenderedEmail;

  protected baseLayout(title: string, body: string): string {
    return `<!doctype html><html lang="es"><body style="font-family:Arial,Helvetica,sans-serif;color:#1f2937;line-height:1.5">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <h2 style="margin:0 0 16px">${title}</h2>
    ${body}
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>
    <p style="font-size:12px;color:#6b7280">Luriun Facturación Electrónica</p>
  </div></body></html>`;
  }

  protected money(total?: number): string {
    if (total === undefined) {
      return '';
    }
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(total);
  }

  /** Fila de tabla etiqueta/valor con el valor resaltado. */
  protected strongRow(label: string, value: string): string {
    return `<tr><td style="padding:4px 12px 4px 0;color:#6b7280">${label}</td><td style="padding:4px 0"><strong>${value}</strong></td></tr>`;
  }
}

/** Correo para el CLIENTE (comprador). */
export class CustomerInvoiceEmail extends InvoiceEmail {
  render(): RenderedEmail {
    if (this.event.status === 'ISSUED') {
      return this.renderIssued();
    }
    return this.renderFailed();
  }

  private renderIssued(): RenderedEmail {
    const pairs: Array<[string, string | undefined]> = [
      ['Número', this.event.providerBillNumber],
      ['CUFE', this.event.cufe],
      ['Total', this.money(this.event.total)],
    ];
    let rows = '';
    for (const [label, value] of pairs) {
      if (!value) {
        continue;
      }
      rows += this.strongRow(label, value);
    }

    let link = '';
    if (this.event.publicUrl) {
      link = `<p><a href="${this.event.publicUrl}" style="background:#2563eb;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">Ver factura</a></p>`;
    }

    const greeting = this.event.customer.name
      ? ` ${this.event.customer.name}`
      : '';
    return {
      subject: `Tu factura electrónica ${this.event.providerBillNumber ?? ''} ha sido emitida`,
      html: this.baseLayout(
        'Tu factura electrónica ha sido emitida',
        `<p>Hola${greeting}, tu factura fue validada ante la DIAN.</p>
         <table style="border-collapse:collapse;margin:12px 0">${rows}</table>${link}`,
      ),
    };
  }

  private renderFailed(): RenderedEmail {
    const greeting = this.event.customer.name
      ? ` ${this.event.customer.name}`
      : '';
    return {
      subject: `No pudimos emitir tu factura electrónica`,
      html: this.baseLayout(
        'Hubo un problema con tu factura',
        `<p>Hola${greeting}, no pudimos emitir tu factura electrónica en este momento. Nuestro equipo ya fue notificado.</p>`,
      ),
    };
  }
}

/** Correo para el VENDEDOR. */
export class SellerInvoiceEmail extends InvoiceEmail {
  render(): RenderedEmail {
    if (this.event.status === 'ISSUED') {
      return this.renderIssued();
    }
    return this.renderFailed();
  }

  private renderIssued(): RenderedEmail {
    const customerLabel =
      this.event.customer.name ?? this.event.customer.email ?? '—';
    return {
      subject: `Factura ${this.event.providerBillNumber ?? this.event.referenceCode} emitida`,
      html: this.baseLayout(
        'Factura emitida correctamente',
        `<p>La factura de la venta <strong>${this.event.referenceCode}</strong> fue emitida y validada.</p>
         <table style="border-collapse:collapse;margin:12px 0">
           <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Número</td><td style="padding:4px 0"><strong>${this.event.providerBillNumber ?? '—'}</strong></td></tr>
           <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Cliente</td><td style="padding:4px 0">${customerLabel}</td></tr>
           <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Total</td><td style="padding:4px 0">${this.money(this.event.total)}</td></tr>
         </table>`,
      ),
    };
  }

  private renderFailed(): RenderedEmail {
    return {
      subject: `⚠️ Falló la emisión de la factura ${this.event.referenceCode}`,
      html: this.baseLayout(
        'Falló la emisión de una factura',
        `<p>La factura de la venta <strong>${this.event.referenceCode}</strong> no pudo emitirse.</p>
       <p style="color:#b91c1c">${this.event.errorMessage ?? 'Error desconocido del proveedor.'}</p>`,
      ),
    };
  }
}
