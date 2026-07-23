import { Module } from '@nestjs/common';
import { InvoiceProviderContext } from './provider.context';
import { INVOICE_PROVIDERS_TOKEN } from '../types/tokens/injection.tokens';
import { IInvoiceProvider } from './provider.interface';
import { FactusProvider } from './factus/factus.provider';
import { FactusAuthService } from './factus/factus-auth.service';
import { FactusController } from './factus/factus.controller';

/**
 * Registers the Record<string, IInvoiceProvider> consumed by the
 * InvoiceProviderContext (Strategy pattern).
 *
 * Adding a new provider (e.g. Alegra) = create its folder
 * `providers/alegra/*`, declare it here as a provider and add it to the factory.
 * The core (context, invoice service, processor) does not change.
 */
@Module({
  controllers: [FactusController],
  providers: [
    FactusAuthService,
    FactusProvider,
    {
      provide: INVOICE_PROVIDERS_TOKEN,
      useFactory: (
        factus: FactusProvider,
      ): Record<string, IInvoiceProvider> => {
        const providers: IInvoiceProvider[] = [factus];
        const registry: Record<string, IInvoiceProvider> = {};
        for (const provider of providers) {
          registry[provider.key] = provider;
        }
        return registry;
      },
      inject: [FactusProvider],
    },
    InvoiceProviderContext,
  ],
  exports: [InvoiceProviderContext],
})
export class ProvidersModule {}
