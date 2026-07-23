import { Invoice } from './domain/invoice.entity';
import { IssueResult } from './domain/issue-result';
import { InvoiceStatusResult } from './domain/invoice-status-result';

/**
 * «algebra» (M1) — Álgebra de **capacidades** de un proveedor de facturación.
 *
 * Reformulación del Expression Problem (Técnica multiparadigma, Criterio 2.2 /
 * híbrido): un proveedor deja de ser una interfaz monolítica con N operaciones y
 * pasa a exponer el **vocabulario primitivo** que las operaciones componen
 * (transporte autenticado, rutas y traducciones dominio↔proveedor). Las
 * **operaciones** (`issueInvoice`, `deleteInvoice`, y futuras como
 * `issueCreditNote`) viven en `provider.operations.ts` como funciones que
 * interpretan este álgebra: añadir una operación nueva = una función nueva allí,
 * **sin modificar** los proveedores existentes (Open/Closed en el eje de
 * operaciones). Agregar un proveedor = un nuevo *álgebra-instancia* (nuevo tipo).
 *
 * Los campos usan los códigos DIAN estándar (lo que Factus v2 espera).
 */
export interface ProviderCapabilities {
  /** Clave única del proveedor: 'factus' | 'alegra' | … */
  readonly key: string;

  // --- Rutas específicas del proveedor ---
  /** Ruta de emisión/validación (p. ej. `/v2/bills/validate`). */
  readonly issuePath: string;
  /** Ruta de consulta de estado por número. */
  statusPath(providerBillNumber: string): string;
  /** Ruta de borrado/cancelación por `referenceCode`. */
  deletePath(referenceCode: string): string;

  // --- Transporte autenticado (primitivas) ---
  post<T = unknown>(path: string, body: unknown): Promise<T>;
  get<T = unknown>(path: string): Promise<T>;
  del<T = unknown>(path: string): Promise<T>;

  // --- Traducciones dominio ↔ proveedor (puras salvo prerequisitos de emisión) ---
  /**
   * Traduce la entidad de dominio al payload del proveedor. Puede resolver
   * prerequisitos propios (p. ej. Factus resuelve el rango de numeración) antes
   * de construir la petición.
   */
  toRequest(invoice: Invoice): Promise<unknown>;
  /** Lee la respuesta de emisión y produce el resultado canónico inmutable. */
  fromResponse(raw: unknown): IssueResult;
  /** Lee la respuesta de consulta de estado y produce el resultado canónico. */
  toStatus(providerBillNumber: string, raw: unknown): InvoiceStatusResult;

  /** Descarga el PDF (buffer) o retorna una URL firmada. */
  pdf(providerBillNumber: string): Promise<Buffer | { url: string }>;
}
