import { plainToInstance, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MinLength,
  validateSync,
} from 'class-validator';

/**
 * Environment variable validation at bootstrap (fail-closed).
 * Mirrors the spirit of luriun-api's `validate-security-env`: the app
 * refuses to start if a critical secret is missing or weak.
 */
export enum NodeEnv {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

export class EnvironmentVariables {
  @IsEnum(NodeEnv)
  @IsOptional()
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  PORT = 3002;

  @IsString()
  DATABASE_URL!: string;

  @IsString()
  REDIS_URL!: string;

  @IsString()
  @IsOptional()
  CORS_ORIGIN?: string;

  @IsString()
  @IsOptional()
  DEFAULT_INVOICE_PROVIDER = 'factus';

  // S2S / callback secrets — minimum 16 chars (harden to 32 in prod).
  @IsString()
  @MinLength(16)
  S2S_JWT_SECRET!: string;

  @IsString()
  @MinLength(16)
  CALLBACK_SECRET!: string;

  // Factus (optional at bootstrap; the provider validates their presence when used).
  @IsString()
  @IsOptional()
  FACTUS_BASE_URL?: string;

  @IsString()
  @IsOptional()
  FACTUS_CLIENT_ID?: string;

  @IsString()
  @IsOptional()
  FACTUS_CLIENT_SECRET?: string;

  @IsString()
  @IsOptional()
  FACTUS_USERNAME?: string;

  @IsString()
  @IsOptional()
  FACTUS_PASSWORD?: string;

  // Matias (optional at bootstrap; the provider validates presence when used).
  @IsString()
  @IsOptional()
  MATIAS_BASE_URL?: string;

  @IsString()
  @IsOptional()
  MATIAS_ACCESS_TOKEN?: string;

  @IsString()
  @IsOptional()
  MATIAS_INVOICE_RESOLUTION?: string;

  @IsString()
  @IsOptional()
  MATIAS_INVOICE_PREFIX?: string;

  @IsString()
  @IsOptional()
  MATIAS_CREDIT_NOTE_RESOLUTION?: string;

  @IsString()
  @IsOptional()
  MATIAS_CREDIT_NOTE_PREFIX?: string;

  // Email / SMTP (optional; in dev they point to Mailpit).
  @IsString()
  @IsOptional()
  SMTP_HOST?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  SMTP_PORT?: number;

  @IsString()
  @IsOptional()
  EMAIL_FROM?: string;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const messages: string[] = [];
    for (const error of errors) {
      messages.push(Object.values(error.constraints ?? {}).join(', '));
    }
    const details = messages.join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const weakPlaceholders = ['change-me', 'dev-secret', 'secret', 'password'];
  if (validated.NODE_ENV === NodeEnv.Production) {
    let looksWeak = false;
    for (const placeholder of weakPlaceholders) {
      if (validated.S2S_JWT_SECRET.includes(placeholder)) {
        looksWeak = true;
        break;
      }
    }
    if (looksWeak) {
      throw new Error(
        'S2S_JWT_SECRET looks like a placeholder. Refusing to start in production.',
      );
    }
  }

  return validated;
}
