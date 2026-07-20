import { InvoiceProcessedEvent } from '../invoice-observer.interface';

/**
 * Simple HTML templates for the processed-invoice emails.
 * (In production they can be migrated to Handlebars/MJML; inline HTML is enough here.)
 */

function money(total?: number): string {
  if (total === undefined) return '';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(total);
}

function baseLayout(title: string, body: string): string {
  return `<!doctype html><html lang="es"><body style="font-family:Arial,Helvetica,sans-serif;color:#1f2937;line-height:1.5">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <h2 style="margin:0 0 16px">${title}</h2>
    ${body}
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>
    <p style="font-size:12px;color:#6b7280">Luriun Facturación Electrónica</p>
  </div></body></html>`;
}

/** Email for the CUSTOMER (buyer). */
export function customerInvoiceEmail(event: InvoiceProcessedEvent): {
  subject: string;
  html: string;
} {
  if (event.status === 'ISSUED') {
    const rows = [
      ['Número', event.providerBillNumber],
      ['CUFE', event.cufe],
      ['Total', money(event.total)],
    ]
      .filter(([, v]) => v)
      .map(
        ([k, v]) =>
          `<tr><td style="padding:4px 12px 4px 0;color:#6b7280">${k}</td><td style="padding:4px 0"><strong>${v}</strong></td></tr>`,
      )
      .join('');
    const link = event.publicUrl
      ? `<p><a href="${event.publicUrl}" style="background:#2563eb;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">Ver factura</a></p>`
      : '';
    return {
      subject: `Tu factura electrónica ${event.providerBillNumber ?? ''} ha sido emitida`,
      html: baseLayout(
        'Tu factura electrónica ha sido emitida',
        `<p>Hola${event.customer.name ? ` ${event.customer.name}` : ''}, tu factura fue validada ante la DIAN.</p>
         <table style="border-collapse:collapse;margin:12px 0">${rows}</table>${link}`,
      ),
    };
  }
  return {
    subject: `No pudimos emitir tu factura electrónica`,
    html: baseLayout(
      'Hubo un problema con tu factura',
      `<p>Hola${event.customer.name ? ` ${event.customer.name}` : ''}, no pudimos emitir tu factura electrónica en este momento. Nuestro equipo ya fue notificado.</p>`,
    ),
  };
}

/** Email for the SELLER. */
export function sellerInvoiceEmail(event: InvoiceProcessedEvent): {
  subject: string;
  html: string;
} {
  if (event.status === 'ISSUED') {
    return {
      subject: `Factura ${event.providerBillNumber ?? event.referenceCode} emitida`,
      html: baseLayout(
        'Factura emitida correctamente',
        `<p>La factura de la venta <strong>${event.referenceCode}</strong> fue emitida y validada.</p>
         <table style="border-collapse:collapse;margin:12px 0">
           <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Número</td><td style="padding:4px 0"><strong>${event.providerBillNumber ?? '—'}</strong></td></tr>
           <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Cliente</td><td style="padding:4px 0">${event.customer.name ?? event.customer.email ?? '—'}</td></tr>
           <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Total</td><td style="padding:4px 0">${money(event.total)}</td></tr>
         </table>`,
      ),
    };
  }
  return {
    subject: `⚠️ Falló la emisión de la factura ${event.referenceCode}`,
    html: baseLayout(
      'Falló la emisión de una factura',
      `<p>La factura de la venta <strong>${event.referenceCode}</strong> no pudo emitirse.</p>
       <p style="color:#b91c1c">${event.errorMessage ?? 'Error desconocido del proveedor.'}</p>`,
    ),
  };
}
