/**
 * Typed configuration, grouped by domain. Consumed via ConfigService
 * using dot notation (e.g. config.get('factus.baseUrl')).
 */
export interface FactusConfig {
  baseUrl?: string;
  /** Version prefix of the functional API: 'v1' | 'v2'. The current sandbox
   *  credentials are V2. Does not affect /oauth/token. */
  apiVersion: string;
  /** Manual override of the sales numbering range. If omitted, the
   *  provider automatically resolves the active "Factura de Venta" one. */
  numberingRangeId?: number;
  /** Manual override of the credit-note numbering range. If omitted, the
   *  provider automatically resolves the active "Nota Crédito" one. */
  creditNoteNumberingRangeId?: number;
  clientId?: string;
  clientSecret?: string;
  username?: string;
  password?: string;
}

/**
 * Configuración del proveedor Matias API (UBL 2.1). Autenticación por PAT
 * (MATIAS_ACCESS_TOKEN); numeración por consecutivo persistido con
 * resolución/prefijo por tipo de documento; el resto son defaults de passthrough
 * para sandbox (los IDs numéricos de Matias no mapean 1:1 con los códigos DIAN).
 */
export interface MatiasConfig {
  baseUrl?: string;
  accessToken?: string;

  // Numeración factura
  invoiceResolution?: string;
  invoicePrefix?: string;
  invoiceStart: number;
  invoiceTypeDocumentId: number;
  invoiceOperationTypeId: number;

  // Numeración nota crédito
  creditNoteResolution?: string;
  creditNotePrefix?: string;
  creditNoteStart: number;
  creditNoteTypeDocumentId: number;
  creditNoteOperationTypeId: number;
  creditNoteDiscrepancyResponseId: string;

  // Defaults de passthrough (sandbox)
  defaultCountryId: string;
  defaultCityId: string;
  defaultIdentityDocumentId: string;
  defaultTypeOrganizationId: number;
  defaultTaxRegimeId: number;
  defaultTaxLevelId: number;
  defaultPostalCode?: string;
  defaultQuantityUnitsId: string;
  defaultTypeItemIdentificationsId: string;
  defaultReferencePriceId: string;
  defaultPaymentMethodId: number;
  defaultMeansPaymentId: number;
  defaultTaxId: string;
  taxIdMap: Record<string, string>;

  // Documento
  currencyId?: number;
  sendEmail: boolean;
  graphicRepresentation: boolean;
}

export interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
  fromName: string;
}

export interface AppConfig {
  nodeEnv: string;
  port: number;
  corsOrigin?: string;
  defaultProvider: string;
  redisUrl: string;
  s2sJwtSecret: string;
  callbackSecret: string;
  factus: FactusConfig;
  matias: MatiasConfig;
  mail: MailConfig;
}

/** Parsea un entero de entorno con default. */
const int = (value: string | undefined, fallback: number): number =>
  value !== undefined && value !== '' ? parseInt(value, 10) : fallback;

export default (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3002', 10),
  corsOrigin: process.env.CORS_ORIGIN,
  defaultProvider: process.env.DEFAULT_INVOICE_PROVIDER ?? 'factus',
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  s2sJwtSecret: process.env.S2S_JWT_SECRET ?? '',
  callbackSecret: process.env.CALLBACK_SECRET ?? '',
  factus: {
    baseUrl: process.env.FACTUS_BASE_URL,
    apiVersion: process.env.FACTUS_API_VERSION ?? 'v2',
    numberingRangeId: process.env.FACTUS_NUMBERING_RANGE_ID
      ? parseInt(process.env.FACTUS_NUMBERING_RANGE_ID, 10)
      : undefined,
    creditNoteNumberingRangeId: process.env
      .FACTUS_CREDIT_NOTE_NUMBERING_RANGE_ID
      ? parseInt(process.env.FACTUS_CREDIT_NOTE_NUMBERING_RANGE_ID, 10)
      : undefined,
    clientId: process.env.FACTUS_CLIENT_ID,
    clientSecret: process.env.FACTUS_CLIENT_SECRET,
    username: process.env.FACTUS_USERNAME,
    password: process.env.FACTUS_PASSWORD,
  },
  matias: {
    baseUrl:
      process.env.MATIAS_BASE_URL ??
      'https://sandbox-api.matias-api.com/api/ubl2.1',
    accessToken: process.env.MATIAS_ACCESS_TOKEN,

    invoiceResolution: process.env.MATIAS_INVOICE_RESOLUTION,
    invoicePrefix: process.env.MATIAS_INVOICE_PREFIX,
    invoiceStart: int(process.env.MATIAS_INVOICE_START, 1),
    invoiceTypeDocumentId: int(process.env.MATIAS_INVOICE_TYPE_DOCUMENT_ID, 7),
    invoiceOperationTypeId: int(
      process.env.MATIAS_INVOICE_OPERATION_TYPE_ID,
      1,
    ),

    creditNoteResolution: process.env.MATIAS_CREDIT_NOTE_RESOLUTION,
    creditNotePrefix: process.env.MATIAS_CREDIT_NOTE_PREFIX,
    creditNoteStart: int(process.env.MATIAS_CREDIT_NOTE_START, 1),
    creditNoteTypeDocumentId: int(
      process.env.MATIAS_CREDIT_NOTE_TYPE_DOCUMENT_ID,
      5,
    ),
    creditNoteOperationTypeId: int(
      process.env.MATIAS_CREDIT_NOTE_OPERATION_TYPE_ID,
      12,
    ),
    creditNoteDiscrepancyResponseId:
      process.env.MATIAS_CREDIT_NOTE_DISCREPANCY_RESPONSE_ID ?? '2',

    defaultCountryId: process.env.MATIAS_DEFAULT_COUNTRY_ID ?? '45',
    defaultCityId: process.env.MATIAS_DEFAULT_CITY_ID ?? '836',
    defaultIdentityDocumentId:
      process.env.MATIAS_DEFAULT_IDENTITY_DOCUMENT_ID ?? '3',
    defaultTypeOrganizationId: int(
      process.env.MATIAS_DEFAULT_TYPE_ORGANIZATION_ID,
      2,
    ),
    defaultTaxRegimeId: int(process.env.MATIAS_DEFAULT_TAX_REGIME_ID, 2),
    defaultTaxLevelId: int(process.env.MATIAS_DEFAULT_TAX_LEVEL_ID, 5),
    defaultPostalCode: process.env.MATIAS_DEFAULT_POSTAL_CODE,
    defaultQuantityUnitsId:
      process.env.MATIAS_DEFAULT_QUANTITY_UNITS_ID ?? '1093',
    defaultTypeItemIdentificationsId:
      process.env.MATIAS_DEFAULT_TYPE_ITEM_IDENTIFICATIONS_ID ?? '4',
    defaultReferencePriceId:
      process.env.MATIAS_DEFAULT_REFERENCE_PRICE_ID ?? '1',
    defaultPaymentMethodId: int(
      process.env.MATIAS_DEFAULT_PAYMENT_METHOD_ID,
      1,
    ),
    defaultMeansPaymentId: int(process.env.MATIAS_DEFAULT_MEANS_PAYMENT_ID, 10),
    defaultTaxId: process.env.MATIAS_DEFAULT_TAX_ID ?? '1',
    taxIdMap: process.env.MATIAS_TAX_ID_MAP
      ? (JSON.parse(process.env.MATIAS_TAX_ID_MAP) as Record<string, string>)
      : { '01': '1', '04': '4', '03': '3' },

    currencyId: process.env.MATIAS_CURRENCY_ID
      ? parseInt(process.env.MATIAS_CURRENCY_ID, 10)
      : undefined,
    sendEmail: process.env.MATIAS_SEND_EMAIL !== 'false',
    graphicRepresentation: process.env.MATIAS_GRAPHIC_REPRESENTATION === 'true',
  },
  mail: {
    host: process.env.SMTP_HOST ?? 'localhost',
    port: parseInt(process.env.SMTP_PORT ?? '1025', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || undefined,
    pass: process.env.SMTP_PASS || undefined,
    from: process.env.EMAIL_FROM ?? 'facturacion@luriun.co',
    fromName: process.env.EMAIL_FROM_NAME ?? 'Luriun Facturación',
  },
});
