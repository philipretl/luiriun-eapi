import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { BullModule } from '@nestjs/bullmq';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';
import { PrismaModule } from 'nestjs-prisma';
import pino from 'pino';

import configuration from './config/configuration';
import { validateEnv } from './config/env.validation';
import { I18nConfigModule } from './i18n/i18n.module';
import { HealthModule } from './health/health.module';
import { ProvidersModule } from './providers/providers.module';
import { EmailModule } from './email/email.module';
import { ObserversModule } from './observers/observers.module';
import { CallbackModule } from './callbacks/callback.module';
import { InvoiceModule } from './invoices/invoice.module';
import { CreditNoteModule } from './credit-notes/credit-note.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { S2sAuthGuard } from './common/guards/s2s-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate: validateEnv,
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        // A pre-built pino instance is passed (pino-http's `logger` option):
        // this way `level`/`transport`/`redact` are typed by pino.
        logger: pino({
          level: process.env.LOG_LEVEL ?? 'info',
          transport:
            process.env.NODE_ENV !== 'production'
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
          redact: ['req.headers.authorization', 'req.headers.cookie'],
        }),
      },
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([
      { name: 'default', ttl: 60, limit: 100 },
      { name: 'sensitive', ttl: 60, limit: 10 },
    ]),
    PrismaModule.forRoot({ isGlobal: true }),
    JwtModule.register({ global: true }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = new URL(config.getOrThrow<string>('redisUrl'));
        return {
          connection: {
            host: url.hostname,
            port: Number(url.port || 6379),
            password: url.password || undefined,
            // Required by the BullMQ workers.
            maxRetriesPerRequest: null,
          },
        };
      },
    }),
    I18nConfigModule,
    EmailModule,
    ObserversModule,
    CallbackModule,
    ProvidersModule,
    InvoiceModule,
    CreditNoteModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: S2sAuthGuard },
  ],
})
export class AppModule {}
