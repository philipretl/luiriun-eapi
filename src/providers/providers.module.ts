import { Module } from '@nestjs/common';
import { InvoiceProviderContext } from './provider.context';
import { INVOICE_PROVIDERS_TOKEN } from '../types/tokens/injection.tokens';
import { ProviderCapabilities } from './provider.interface';
import { FactusProvider } from './factus/factus.provider';
import { FactusAuthService } from './factus/factus-auth.service';
import { FactusController } from './factus/factus.controller';

/**
 * Registers the Record<string, ProviderCapabilities> consumed by the
 * InvoiceProviderContext (álgebra de capacidades, M1).
 *
 * Adding a new provider (e.g. Alegra) = create its folder `providers/alegra/*`
 * implementing ProviderCapabilities, declare it here and add it to the factory.
 * The core (context, operations, invoice service, processor) does not change.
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
      ): Record<string, ProviderCapabilities> => {
        const providers: ProviderCapabilities[] = [factus];
        const registry: Record<string, ProviderCapabilities> = {};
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
