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
  mail: MailConfig;
}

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
