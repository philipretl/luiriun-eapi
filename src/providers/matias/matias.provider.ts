import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance, isAxiosError } from 'axios';
import { ProviderCapabilities } from '../provider.interface';
import { Invoice } from '../domain/invoice.entity';
import { CreditNote } from '../domain/credit-note.entity';
import { IssueResult } from '../domain/issue-result';
import { CreditNoteResult } from '../domain/credit-note-result';
import { InvoiceStatusResult } from '../domain/invoice-status-result';
import { ProviderRequestError } from '../provider.errors';
import { MatiasConfig } from '../../config/configuration';
import { MatiasAuthService } from './matias-auth.service';
import { MatiasConsecutiveService } from './matias-consecutive.service';
import { MatiasProviderDefaults } from './matias.defaults';
import {
  buildMatiasInvoiceRequest,
  MatiasNumbering,
} from './matias-request.builder';
import { buildMatiasCreditNoteRequest } from './matias-credit-note.builder';
import { readMatiasResponse } from './matias-response.reader';
import { readMatiasCreditNoteResponse } from './matias-credit-note.reader';
import { MatiasDocumentResponse } from './matias.types';

/**
 * Matias como **álgebra de capacidades** ({@link ProviderCapabilities}, M1).
 * Nueva *álgebra-instancia* añadida **sin modificar** Factus ni el núcleo
 * (contexto, operaciones, servicio, processor): demostración del Expression
 * Problem en el eje de tipos (agregar proveedor = nuevo tipo). Expone el
 * vocabulario primitivo (transporte PAT, rutas y traducciones dominio↔Matias) y
 * las operaciones (`issueInvoice`, `issueCreditNote`) las componen las funciones
 * de `provider.operations.ts`, idénticas para todos los proveedores.
 */
@Injectable()
export class MatiasProvider implements ProviderCapabilities {
  readonly key = 'matias';
  private readonly logger = new Logger(MatiasProvider.name);
  private readonly http: AxiosInstance;
  private readonly cfg: MatiasConfig;
  private readonly defaults: MatiasProviderDefaults;

  constructor(
    private readonly config: ConfigService,
    private readonly auth: MatiasAuthService,
    private readonly consecutives: MatiasConsecutiveService,
  ) {
    this.cfg = this.config.getOrThrow<MatiasConfig>('matias');
    this.http = axios.create({ baseURL: this.cfg.baseUrl, timeout: 30000 });
    this.defaults = MatiasProviderDefaults.fromConfig(this.cfg);
  }

  // --- Rutas específicas del proveedor ---

  readonly issuePath = '/invoice';
  readonly creditNotePath = '/notes/credit';

  statusPath(providerBillNumber: string): string {
    // Endpoint de "Búsqueda y Estados" (best-effort; confirmar en la cuenta).
    return `/status/${encodeURIComponent(providerBillNumber)}`;
  }

  deletePath(referenceCode: string): string {
    return `/documents/${encodeURIComponent(referenceCode)}`;
  }

  // --- Traducciones dominio ↔ Matias ---

  /**
   * Resuelve el consecutivo (persistido, atómico) y traduce la factura al payload
   * de Matias. Espejo del `toRequest` de Factus, que resuelve el rango de
   * numeración antes de construir la petición.
   */
  async toRequest(invoice: Invoice): Promise<unknown> {
    const prefix = this.cfg.invoicePrefix ?? '';
    const documentNumber = await this.consecutives.next(
      invoice.tenantId,
      'invoice',
      prefix,
      this.cfg.invoiceStart,
    );
    const numbering: MatiasNumbering = {
      resolutionNumber: this.requireResolution(
        this.cfg.invoiceResolution,
        'MATIAS_INVOICE_RESOLUTION',
      ),
      prefix,
      documentNumber: String(documentNumber),
      typeDocumentId: this.cfg.invoiceTypeDocumentId,
      operationTypeId: this.cfg.invoiceOperationTypeId,
    };
    return buildMatiasInvoiceRequest(invoice, numbering, this.defaults, {
      sendEmail: this.cfg.sendEmail,
      graphicRepresentation: this.cfg.graphicRepresentation,
      currencyId: this.cfg.currencyId,
    });
  }

  fromResponse(raw: unknown): IssueResult {
    return readMatiasResponse(raw as MatiasDocumentResponse);
  }

  /**
   * Resuelve el consecutivo de **notas crédito** (secuencia propia) y traduce.
   * Matias exige cliente en la nota crédito: si la entidad no lo trae, se rechaza
   * con un error claro (no se puede copiar del documento referenciado como en
   * Factus).
   */
  async toCreditNoteRequest(creditNote: CreditNote): Promise<unknown> {
    if (!creditNote.customer) {
      throw new ProviderRequestError(
        'Matias requiere el bloque `customer` en la nota crédito (no lo copia de la factura referenciada). Envíe el cliente en el request.',
        400,
      );
    }
    const prefix = this.cfg.creditNotePrefix ?? '';
    const documentNumber = await this.consecutives.next(
      creditNote.tenantId,
      'credit_note',
      prefix,
      this.cfg.creditNoteStart,
    );
    const numbering: MatiasNumbering = {
      resolutionNumber: this.requireResolution(
        this.cfg.creditNoteResolution,
        'MATIAS_CREDIT_NOTE_RESOLUTION',
      ),
      prefix,
      documentNumber: String(documentNumber),
      typeDocumentId: this.cfg.creditNoteTypeDocumentId,
      operationTypeId: this.cfg.creditNoteOperationTypeId,
    };
    return buildMatiasCreditNoteRequest(creditNote, numbering, this.defaults, {
      sendEmail: this.cfg.sendEmail,
      graphicRepresentation: this.cfg.graphicRepresentation,
      currencyId: this.cfg.currencyId,
      discrepancyResponseId: this.cfg.creditNoteDiscrepancyResponseId,
    });
  }

  fromCreditNoteResponse(raw: unknown): CreditNoteResult {
    return readMatiasCreditNoteResponse(raw as MatiasDocumentResponse);
  }

  toStatus(providerBillNumber: string, raw: unknown): InvoiceStatusResult {
    const data = raw as MatiasDocumentResponse;
    const status =
      data.response?.StatusDescription ??
      (data.success ? 'processed' : 'unknown');
    return new InvoiceStatusResult(providerBillNumber, String(status), data);
  }

  async pdf(providerBillNumber: string): Promise<{ url: string }> {
    // Matias devuelve la URL del PDF en la respuesta de emisión (persistida en
    // pdfUrl). La descarga por número usa el mismo esquema público.
    return {
      url: `${this.cfg.baseUrl}/invoice/${encodeURIComponent(providerBillNumber)}/pdf`,
    };
  }

  private requireResolution(value: string | undefined, envVar: string): string {
    if (!value) {
      throw new ProviderRequestError(
        `Matias no está configurado: falta ${envVar}`,
        500,
      );
    }
    return value;
  }

  // --- Transporte autenticado (primitivas del álgebra) ---

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.auth.getToken()}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
  }

  async get<T = unknown>(path: string): Promise<T> {
    try {
      const { data } = await this.http.get<T>(path, {
        headers: this.headers(),
      });
      return data;
    } catch (err) {
      throw this.mapError(err);
    }
  }

  async post<T = unknown>(path: string, body: unknown): Promise<T> {
    try {
      const { data } = await this.http.post<T>(path, body, {
        headers: this.headers(),
      });
      return data;
    } catch (err) {
      throw this.mapError(err);
    }
  }

  async del<T = unknown>(path: string): Promise<T> {
    try {
      const { data } = await this.http.delete<T>(path, {
        headers: this.headers(),
      });
      return data;
    } catch (err) {
      throw this.mapError(err);
    }
  }

  /** Propaga el detalle del proveedor para diagnóstico/errorMessage. */
  private mapError(err: unknown): unknown {
    if (isAxiosError(err) && err.response) {
      const detail = JSON.stringify(err.response.data);
      return new ProviderRequestError(
        `Matias respondió ${err.response.status}: ${detail}`,
        err.response.status,
        err.response.data,
      );
    }
    return err;
  }
}
