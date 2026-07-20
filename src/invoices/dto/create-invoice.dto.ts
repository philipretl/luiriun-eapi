import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

/** Contact (customer or seller) for the Observer notifications. */
export class PartyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;
}

export class TaxDto {
  @IsString()
  code!: string; // "01" VAT

  @IsString()
  rate!: string; // "19.00"
}

export class PaymentDetailDto {
  @IsOptional()
  @IsInt()
  paymentForm?: number; // 1 cash, 2 credit

  @IsOptional()
  @IsString()
  paymentMethodCode?: string; // "10" cash

  @IsOptional()
  @IsString()
  referenceCode?: string;

  @IsOptional()
  @IsString()
  amount?: string;

  @IsOptional()
  @IsString()
  dueDate?: string; // YYYY-MM-DD
}

export class CustomerDto {
  @IsString()
  @IsNotEmpty()
  identification!: string;

  @IsOptional()
  @IsString()
  identificationDocumentCode?: string; // "13" national ID, "31" NIT

  @IsOptional()
  @IsString()
  dv?: string;

  @IsOptional()
  @IsString()
  names?: string;

  @IsOptional()
  @IsString()
  company?: string;

  @IsOptional()
  @IsString()
  tradeName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  legalOrganizationCode?: string; // "1" legal entity, "2" natural person

  @IsOptional()
  @IsString()
  tributeCode?: string; // "01" VAT, "ZZ" not applicable

  @IsOptional()
  @IsString()
  countryCode?: string; // "CO"

  @IsOptional()
  @IsString()
  municipalityCode?: string; // DIAN municipality code
}

export class InvoiceItemDto {
  @IsString()
  @IsNotEmpty()
  codeReference!: string;

  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsNumber()
  @Min(0)
  quantity!: number;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsOptional()
  @IsNumber()
  discountRate?: number;

  @IsOptional()
  @IsString()
  unitMeasureCode?: string; // "94"

  @IsOptional()
  @IsString()
  standardCode?: string; // "999"

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TaxDto)
  taxes?: TaxDto[];
}

/**
 * Canonical payload sent by luriun-api to issue an invoice (aligned with
 * Factus v2). The microservice does not recalculate amounts.
 */
export class CreateInvoiceDto {
  @IsString()
  @IsNotEmpty()
  tenantId!: string;

  @IsOptional()
  @IsString()
  provider?: string; // defaults to DEFAULT_INVOICE_PROVIDER

  @IsString()
  @IsNotEmpty()
  referenceCode!: string;

  @IsOptional()
  @IsString()
  document?: string; // "01"

  // Optional: the microservice resolves the "Factura de Venta" (sales invoice)
  // range automatically. Only sent as a manual override.
  @IsOptional()
  @IsInt()
  numberingRangeId?: number;

  @IsOptional()
  @IsString()
  operationType?: string; // "10"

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

  @ValidateNested()
  @Type(() => CustomerDto)
  customer!: CustomerDto;

  @ValidateNested()
  @Type(() => PartyDto)
  @IsOptional()
  seller?: PartyDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InvoiceItemDto)
  items!: InvoiceItemDto[];
}
