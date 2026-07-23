import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { validationExceptionFactory } from './common/validation/validation-exception.factory';

const DEV_ORIGINS = ['http://localhost:3000', 'http://localhost:3001'];

function resolveCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN;
  if (raw) {
    const origins: string[] = [];
    for (const part of raw.split(',')) {
      const origin = part.trim();
      if (origin) {
        origins.push(origin);
      }
    }
    return origins;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'CORS_ORIGIN must be set in production. Refusing to start with wildcard CORS.',
    );
  }
  return DEV_ORIGINS;
}

/**
 * Registers the OpenAPI document and serves it through:
 *  - Scalar (modern interactive reference)  → GET /docs
 *  - Raw OpenAPI 3 JSON                      → GET /openapi.json
 */
function setupApiDocs(app: Parameters<typeof SwaggerModule.setup>[1]): void {
  const config = new DocumentBuilder()
    .setTitle('Luriun E-Invoicing API')
    .setDescription(
      'Multi-provider electronic invoicing microservice (Factus first). ' +
        'Receives a canonical invoice, issues it through a provider (Strategy ' +
        'pattern) and notifies observers/callbacks (async, BullMQ).',
    )
    .setVersion('0.1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      's2s',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  // Raw spec (importable into Bruno/Postman or for client generation).
  SwaggerModule.setup('openapi', app, document, {
    jsonDocumentUrl: 'openapi.json',
    swaggerUiEnabled: false,
  });

  // Modern UI (Scalar) with a built-in API client.
  app.use(
    '/docs',
    apiReference({ theme: 'purple', spec: { content: document } }),
  );
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // Pino as the application logger.
  app.useLogger(app.get(Logger));

  // Trust the first proxy (Railway / load balancer) for the real client IP.
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  app.enableShutdownHooks();

  // Security headers. CSP is disabled because the only HTML served is the API
  // reference (Scalar), which loads its assets from a CDN.
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.enableCors({ origin: resolveCorsOrigins(), credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      // Returns { statusCode, message, errors:{field:[...]} } instead of a
      // generic "Bad Request", so the client knows exactly what failed.
      exceptionFactory: validationExceptionFactory,
    }),
  );

  setupApiDocs(app);

  await app.listen(process.env.PORT ?? 3002);
}

void bootstrap();
