import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, isAxiosError } from 'axios';
import { IInvoiceProvider } from '../provider.interface';
import { Invoice } from '../domain/invoice.entity';
import { IssueResult } from '../domain/issue-result';
import { InvoiceStatusResult } from '../domain/invoice-status-result';
import { FactusConfig } from '../../config/configuration';
import { FactusAuthService } from './factus-auth.service';
import { FactusRequestBuilder } from './factus-request.builder';
import { FactusResponseReader } from './factus-response.reader';
import { FactusBillResponse } from './factus.types';
import { ProviderRequestError } from '../provider.errors';

/**
 * Factus adapter (implements the canonical IInvoiceProvider contract).
 * Translates the canonical invoice into Factus's format, sends it to
 * `POST /v1/bills/validate` and maps the response back to canonical.
 */
@Injectable()
export class FactusProvider implements IInvoiceProvider {
  readonly key = 'factus';
  private readonly logger = new Logger(FactusProvider.name);
  private readonly http: AxiosInstance;
  /** API version prefix (v1 | v2). The current credentials are V2. */
  private readonly v: string;

  /** Cache of the "Sales Invoice" numbering range (short TTL). */
  private salesRangeId?: number;
  private salesRangeCachedAt = 0;
  private static readonly RANGE_TTL_MS = 10 * 60 * 1000;

  constructor(
    private readonly config: ConfigService,
    private readonly auth: FactusAuthService,
  ) {
    const cfg = this.config.getOrThrow<FactusConfig>('factus');
    this.v = cfg.apiVersion || 'v2';
    this.http = axios.create({ baseURL: cfg.baseUrl, timeout: 30000 });
  }

  async issueInvoice(input: Invoice): Promise<IssueResult> {
    // The microservice resolves the numbering range automatically: the
    // client (luriun-api) does not need to know Factus's internal IDs.
    // If an explicit numberingRangeId is provided, it is honored as an override.
    const current = input.numberingRangeId;
    const numberingRangeId =
      current && current > 0 ? current : await this.resolveSalesRangeId();
    input.setNumberingRange(numberingRangeId);

    const payload = new FactusRequestBuilder(input).build();
    const response = await this.authedPost<FactusBillResponse>(
      `/${this.v}/bills/validate`,
      payload,
    );
    return new FactusResponseReader(response).toResult();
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
   * Deletes a bill by its `reference_code`. Only works while the bill is NOT
   * yet validated by the DIAN (i.e. pending). Useful to unblock the 409
   * "Se encontró una factura pendiente por enviar a la DIAN".
   */
  async deleteInvoice(referenceCode: string): Promise<unknown> {
    return this.authedDelete<unknown>(
      `/${this.v}/bills/destroy/reference/${encodeURIComponent(referenceCode)}`,
    );
  }

  async getInvoice(providerBillNumber: string): Promise<InvoiceStatusResult> {
    const token = await this.auth.getToken();
    const { data } = await this.http.get<FactusBillResponse>(
      `/${this.v}/bills/show/${encodeURIComponent(providerBillNumber)}`,
      { headers: this.headers(token) },
    );
    return new InvoiceStatusResult(
      providerBillNumber,
      String(data.status ?? 'unknown'),
      data,
    );
  }

  async downloadPdf(providerBillNumber: string): Promise<{ url: string }> {
    // Factus exposes download by number; we return the authenticated URL.
    const cfg = this.config.getOrThrow<FactusConfig>('factus');
    return {
      url: `${cfg.baseUrl}/${this.v}/bills/download-pdf/${encodeURIComponent(providerBillNumber)}`,
    };
  }

  /**
   * Lists the account's numbering ranges (to find the valid
   * numbering_range_id to use when issuing).
   */
  async listNumberingRanges(): Promise<unknown> {
    const token = await this.auth.getToken();
    const { data } = await this.http.get(`/${this.v}/numbering-ranges`, {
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
  private async authedPost<T>(path: string, body: unknown): Promise<T> {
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
      // Propagates the provider's detail for diagnostics/errorMessage.
      if (isAxiosError(err) && err.response) {
        const detail = JSON.stringify(err.response.data);
        throw new ProviderRequestError(
          `Factus respondió ${err.response.status}: ${detail}`,
          err.response.status,
          err.response.data,
        );
      }
      throw err;
    }
  }

  /**
   * Authenticated DELETE with a single retry on 401 (expired token):
   * invalidates the token, re-authenticates and retries once.
   */
  private async authedDelete<T>(path: string): Promise<T> {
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
      // Propagates the provider's detail for diagnostics/errorMessage.
      if (isAxiosError(err) && err.response) {
        const detail = JSON.stringify(err.response.data);
        throw new ProviderRequestError(
          `Factus respondió ${err.response.status}: ${detail}`,
          err.response.status,
          err.response.data,
        );
      }
      throw err;
    }
  }
}
