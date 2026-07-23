import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, isAxiosError } from 'axios';
import { ProviderCapabilities } from '../provider.interface';
import { Invoice } from '../domain/invoice.entity';
import { CreditNote } from '../domain/credit-note.entity';
import { IssueResult } from '../domain/issue-result';
import { CreditNoteResult } from '../domain/credit-note-result';
import { InvoiceStatusResult } from '../domain/invoice-status-result';
import { FactusConfig } from '../../config/configuration';
import { FactusAuthService } from './factus-auth.service';
import { buildFactusRequest } from './factus-request.builder';
import { readFactusResponse } from './factus-response.reader';
import { buildFactusCreditNoteRequest } from './factus-credit-note.builder';
import { readFactusCreditNoteResponse } from './factus-credit-note.reader';
import { FactusBillResponse } from './factus.types';
import { ProviderRequestError } from '../provider.errors';

/**
 * Factus como **álgebra de capacidades** ({@link ProviderCapabilities}, M1).
 * Expone el vocabulario primitivo (transporte autenticado, rutas y traducciones
 * dominio↔Factus); las operaciones (`issueInvoice`, `deleteInvoice`, …) las
 * componen las funciones de `provider.operations.ts`. Traduce el modelo canónico
 * al formato v2 de Factus con las funciones puras `buildFactusRequest` /
 * `readFactusResponse`.
 */
@Injectable()
export class FactusProvider implements ProviderCapabilities {
  readonly key = 'factus';
  private readonly logger = new Logger(FactusProvider.name);
  private readonly http: AxiosInstance;
  /** API version prefix (v1 | v2). The current credentials are V2. */
  private readonly v: string;

  /** Cache of the "Sales Invoice" numbering range (short TTL). */
  private salesRangeId?: number;
  private salesRangeCachedAt = 0;
  /** Cache of the "Credit Note" numbering range (short TTL). */
  private creditNoteRangeId?: number;
  private creditNoteRangeCachedAt = 0;
  private static readonly RANGE_TTL_MS = 10 * 60 * 1000;

  constructor(
    private readonly config: ConfigService,
    private readonly auth: FactusAuthService,
  ) {
    const cfg = this.config.getOrThrow<FactusConfig>('factus');
    this.v = cfg.apiVersion || 'v2';
    this.http = axios.create({ baseURL: cfg.baseUrl, timeout: 30000 });
  }

  // --- Rutas específicas del proveedor ---

  get issuePath(): string {
    return `/${this.v}/bills/validate`;
  }

  statusPath(providerBillNumber: string): string {
    return `/${this.v}/bills/show/${encodeURIComponent(providerBillNumber)}`;
  }

  deletePath(referenceCode: string): string {
    return `/${this.v}/bills/destroy/reference/${encodeURIComponent(referenceCode)}`;
  }

  get creditNotePath(): string {
    return `/${this.v}/credit-notes/validate`;
  }

  // --- Traducciones dominio ↔ Factus ---

  /**
   * Resuelve el rango de numeración automáticamente (el cliente no necesita
   * conocer los IDs internos de Factus; un `numberingRangeId` explícito se honra
   * como override) y traduce la entidad al payload v2.
   */
  async toRequest(invoice: Invoice): Promise<unknown> {
    const current = invoice.numberingRangeId;
    const numberingRangeId =
      current && current > 0 ? current : await this.resolveSalesRangeId();
    invoice.setNumberingRange(numberingRangeId);
    return buildFactusRequest(invoice);
  }

  fromResponse(raw: unknown): IssueResult {
    return readFactusResponse(raw as FactusBillResponse);
  }

  /**
   * Resuelve el rango de numeración de **notas crédito** (distinto al de venta;
   * un `numberingRangeId` explícito se honra como override) y traduce la entidad
   * al payload v2 de nota crédito.
   */
  async toCreditNoteRequest(creditNote: CreditNote): Promise<unknown> {
    const current = creditNote.numberingRangeId;
    const numberingRangeId =
      current && current > 0 ? current : await this.resolveCreditNoteRangeId();
    creditNote.setNumberingRange(numberingRangeId);
    return buildFactusCreditNoteRequest(creditNote);
  }

  /**
   * Lee la respuesta y **enriquece** el VO con las URLs de descarga, que Factus
   * no incluye en la respuesta de nota crédito: se construyen de forma
   * determinística por número (`/v2/credit-notes/:number/download-pdf|xml`),
   * igual que {@link pdf} hace para la factura.
   */
  fromCreditNoteResponse(raw: unknown): CreditNoteResult {
    const result = readFactusCreditNoteResponse(raw as FactusBillResponse);
    const number = result.creditNoteNumber;
    if (!number) {
      return result;
    }
    const cfg = this.config.getOrThrow<FactusConfig>('factus');
    const encoded = encodeURIComponent(number);
    return new CreditNoteResult({
      creditNoteNumber: result.creditNoteNumber,
      cude: result.cude,
      qrUrl: result.qrUrl,
      publicUrl: result.publicUrl,
      pdfUrl:
        result.pdfUrl ??
        `${cfg.baseUrl}/${this.v}/credit-notes/${encoded}/download-pdf`,
      xmlUrl:
        result.xmlUrl ??
        `${cfg.baseUrl}/${this.v}/credit-notes/${encoded}/download-xml`,
      raw: result.raw,
    });
  }

  toStatus(providerBillNumber: string, raw: unknown): InvoiceStatusResult {
    const data = raw as FactusBillResponse;
    return new InvoiceStatusResult(
      providerBillNumber,
      String(data.status ?? 'unknown'),
      data,
    );
  }

  async pdf(providerBillNumber: string): Promise<{ url: string }> {
    // Factus exposes download by number; we return the authenticated URL.
    const cfg = this.config.getOrThrow<FactusConfig>('factus');
    return {
      url: `${cfg.baseUrl}/${this.v}/bills/download-pdf/${encodeURIComponent(providerBillNumber)}`,
    };
  }

  /**
   * Resolves (and caches) the id of the active "Sales Invoice" numbering
   * range. Allows an override via the FACTUS_NUMBERING_RANGE_ID env var.
   */
  private async resolveSalesRangeId(): Promise<number> {
    const cfg = this.config.getOrThrow<FactusConfig>('factus');
    if (cfg.numberingRangeId && cfg.numberingRangeId > 0) {
      return cfg.numberingRangeId;
    }
    const now = Date.now();
    if (
      this.salesRangeId &&
      now - this.salesRangeCachedAt < FactusProvider.RANGE_TTL_MS
    ) {
      return this.salesRangeId;
    }

    const ranges = await this.fetchNumberingRanges();
    let sales:
      | { id: number; document?: string; prefix?: string; is_active?: boolean }
      | undefined;
    for (const range of ranges) {
      if (
        range?.is_active &&
        typeof range.document === 'string' &&
        range.document.toLowerCase().includes('factura de venta')
      ) {
        sales = range;
        break;
      }
    }
    if (!sales?.id) {
      throw new Error(
        'No se encontró un rango de numeración activo de "Factura de Venta" en la cuenta Factus. ' +
          'Configura FACTUS_NUMBERING_RANGE_ID o crea el rango en Factus.',
      );
    }
    this.salesRangeId = Number(sales.id);
    this.salesRangeCachedAt = now;
    this.logger.log(
      `Rango de numeración de venta resuelto: ${this.salesRangeId} (${sales.prefix ?? ''}).`,
    );
    return this.salesRangeId;
  }

  /**
   * Resolves (and caches) the id of the active "Credit Note" numbering range
   * (distinct from the sales one). Allows an override via the
   * FACTUS_CREDIT_NOTE_NUMBERING_RANGE_ID env var.
   */
  private async resolveCreditNoteRangeId(): Promise<number> {
    const cfg = this.config.getOrThrow<FactusConfig>('factus');
    if (cfg.creditNoteNumberingRangeId && cfg.creditNoteNumberingRangeId > 0) {
      return cfg.creditNoteNumberingRangeId;
    }
    const now = Date.now();
    if (
      this.creditNoteRangeId &&
      now - this.creditNoteRangeCachedAt < FactusProvider.RANGE_TTL_MS
    ) {
      return this.creditNoteRangeId;
    }

    const ranges = await this.fetchNumberingRanges();
    let creditNote:
      | { id: number; document?: string; prefix?: string; is_active?: boolean }
      | undefined;
    for (const range of ranges) {
      const document =
        typeof range.document === 'string' ? range.document.toLowerCase() : '';
      if (
        range?.is_active &&
        document.includes('nota') &&
        (document.includes('credito') || document.includes('crédito'))
      ) {
        creditNote = range;
        break;
      }
    }
    if (!creditNote?.id) {
      throw new Error(
        'No se encontró un rango de numeración activo de "Nota Crédito" en la cuenta Factus. ' +
          'Configura FACTUS_CREDIT_NOTE_NUMBERING_RANGE_ID o crea el rango en Factus.',
      );
    }
    this.creditNoteRangeId = Number(creditNote.id);
    this.creditNoteRangeCachedAt = now;
    this.logger.log(
      `Rango de numeración de nota crédito resuelto: ${this.creditNoteRangeId} (${creditNote.prefix ?? ''}).`,
    );
    return this.creditNoteRangeId;
  }

  private async fetchNumberingRanges(): Promise<
    Array<{
      id: number;
      document?: string;
      prefix?: string;
      is_active?: boolean;
    }>
  > {
    const token = await this.auth.getToken();
    const { data } = await this.http.get(`/${this.v}/numbering-ranges`, {
      headers: this.headers(token),
    });
    // Factus structure: { status, message, data: { data: [...], pagination } }
    const d = data as { data?: { data?: unknown[] } | unknown[] };
    const inner = (d?.data as { data?: unknown[] })?.data ?? d?.data ?? [];
    return (Array.isArray(inner) ? inner : []) as Array<{
      id: number;
      document?: string;
      prefix?: string;
      is_active?: boolean;
    }>;
  }

  /**
   * Lists the account's numbering ranges (to find the valid
   * numbering_range_id to use when issuing). Used by FactusController.
   */
  async listNumberingRanges(): Promise<unknown> {
    const token = await this.auth.getToken();
    const { data } = await this.http.get(`/${this.v}/numbering-ranges`, {
      headers: this.headers(token),
    });
    return data;
  }

  // --- Transporte autenticado (primitivas del álgebra) ---

  /** Authenticated GET (adds the bearer token). */
  async get<T = unknown>(path: string): Promise<T> {
    const token = await this.auth.getToken();
    const { data } = await this.http.get<T>(path, {
      headers: this.headers(token),
    });
    return data;
  }

  private headers(token: string): Record<string, string> {
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
  }

  /**
   * Authenticated POST with a single retry on 401 (expired token):
   * invalidates the token, re-authenticates and retries once.
   */
  async post<T = unknown>(path: string, body: unknown): Promise<T> {
    try {
      const token = await this.auth.getToken();
      const { data } = await this.http.post<T>(path, body, {
        headers: this.headers(token),
      });
      return data;
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 401) {
        this.logger.warn('401 de Factus; re-autenticando y reintentando.');
        this.auth.invalidate();
        const token = await this.auth.getToken();
        const { data } = await this.http.post<T>(path, body, {
          headers: this.headers(token),
        });
        return data;
      }
      throw this.mapError(err);
    }
  }

  /**
   * Authenticated DELETE with a single retry on 401 (expired token):
   * invalidates the token, re-authenticates and retries once.
   */
  async del<T = unknown>(path: string): Promise<T> {
    try {
      const token = await this.auth.getToken();
      const { data } = await this.http.delete<T>(path, {
        headers: this.headers(token),
      });
      return data;
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 401) {
        this.logger.warn('401 de Factus; re-autenticando y reintentando.');
        this.auth.invalidate();
        const token = await this.auth.getToken();
        const { data } = await this.http.delete<T>(path, {
          headers: this.headers(token),
        });
        return data;
      }
      throw this.mapError(err);
    }
  }

  /** Propagates the provider's detail for diagnostics/errorMessage. */
  private mapError(err: unknown): unknown {
    if (isAxiosError(err) && err.response) {
      const detail = JSON.stringify(err.response.data);
      return new ProviderRequestError(
        `Factus respondió ${err.response.status}: ${detail}`,
        err.response.status,
        err.response.data,
      );
    }
    return err;
  }
}
