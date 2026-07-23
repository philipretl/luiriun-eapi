import { Invoice } from './domain/invoice.entity';
import { IssueResult } from './domain/issue-result';
import { InvoiceStatusResult } from './domain/invoice-status-result';

/**
 * Contrato canónico que TODO proveedor de facturación debe implementar.
 * El modelo canónico es agnóstico del proveedor (ver `domain/`); cada adaptador
 * traduce entidad de dominio ↔ su propio formato. Agregar Alegra = una nueva
 * clase que implemente esta interfaz.
 *
 * Los campos usan los códigos DIAN estándar (que es lo que Factus v2 espera).
 */
export interface IInvoiceProvider {
  /** Clave única del proveedor: 'factus' | 'alegra' | … */
  readonly key: string;

  /** Emite y valida una factura ante el proveedor/DIAN. */
  issueInvoice(input: Invoice): Promise<IssueResult>;

  /** Consulta el estado de un documento por su número. */
  getInvoice(providerBillNumber: string): Promise<InvoiceStatusResult>;

  /** Descarga el PDF (buffer) o retorna una URL firmada. */
  downloadPdf(providerBillNumber: string): Promise<Buffer | { url: string }>;

  /**
   * Elimina/cancela un documento por su `referenceCode`. Solo válido mientras el
   * documento NO ha sido validado por la DIAN (es decir, sigue pendiente). Se
   * usa para desbloquear el conflicto de "documento pendiente" del proveedor.
   */
  deleteInvoice(referenceCode: string): Promise<unknown>;
}
