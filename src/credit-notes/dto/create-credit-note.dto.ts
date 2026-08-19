import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import {
  CustomerDto,
  InvoiceItemDto,
  PartyDto,
  PaymentDetailDto,
} from '../../invoices/dto/create-invoice.dto';

/**
 * Canonical payload sent by luriun-api to issue a **credit note** (aligned with
 * Factus v2, POST /v2/credit-notes/validate). Reuses the customer/item/payment
 * DTOs of the invoice; adds the DIAN correction concept, the operation type and
 * the reference to the corrected invoice (`billNumber`). The microservice does
 * not recalculate amounts.
 */
export class CreateCreditNoteDto {
  @IsString()
  @IsNotEmpty()
  tenantId!: string;

  @IsOptional()
  @IsString()
  provider?: string; // defaults to DEFAULT_INVOICE_PROVIDER

  @IsString()
  @IsNotEmpty()
  referenceCode!: string;

  /** DIAN correction concept code (reason for the credit note). Required. */
  @IsString()
  @IsNotEmpty()
  correctionConceptCode!: string;

  /** Credit-note operation type. "20" = with reference (default), "22" = without. */
  @IsOptional()
  @IsString()
  customizationId?: string;

  /** Number of the corrected invoice (e.g. "SETP990002519"). */
  @IsOptional()
  @IsString()
  billNumber?: string;

  /**
   * CUFE de la factura corregida. Requerido por Matias
   * (`billing_reference.uuid`); Factus lo ignora (lo resuelve el proveedor).
   */
  @IsOptional()
  @IsString()
  referencedInvoiceUuid?: string;

  /** Fecha (YYYY-MM-DD) de la factura corregida (Matias `billing_reference.date`). */
  @IsOptional()
  @IsString()
  referencedInvoiceDate?: string;

  // Optional: the microservice resolves the "Nota Crédito" range automatically.
  @IsOptional()
  @IsInt()
  numberingRangeId?: number;

  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;

  @IsOptional()
  @IsString()
  observation?: string;

  @IsOptional()
  @IsNumber()
  total?: number;

  @IsOptional()
  @IsString()
  callbackUrl?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentDetailDto)
  paymentDetails?: PaymentDetailDto[];

  // Optional: if omitted, Factus copies the customer from the referenced invoice.
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer?: CustomerDto;

  @ValidateNested()
  @Type(() => PartyDto)
  @IsOptional()
  seller?: PartyDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InvoiceItemDto)
  items!: InvoiceItemDto[];
}
