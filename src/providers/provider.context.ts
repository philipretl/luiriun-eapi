import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import { IInvoiceProvider } from './provider.interface';
import { INVOICE_PROVIDERS_TOKEN } from '../types/tokens/injection.tokens';
import { createI18nMessage } from '../common/helpers/exception.message.helper';
import { TRANSLATION_KEYS } from '../i18n/translation.keys.const';

/**
 * Strategy pattern selector (same design as luriun-api's SaleTypeStrategy):
 * receives a Record<string, IInvoiceProvider> via an injection token and resolves
 * the provider by key, throwing an i18n error if it does not exist.
 */
@Injectable()
export class InvoiceProviderContext {
  constructor(
    @Inject(INVOICE_PROVIDERS_TOKEN)
    private readonly providers: Record<string, IInvoiceProvider>,
    private readonly i18n: I18nService,
  ) {}

  resolve(providerKey: string): IInvoiceProvider {
    const provider = this.providers[providerKey?.toLowerCase()];
    if (!provider) {
      throw new BadRequestException(
        createI18nMessage(TRANSLATION_KEYS.PROVIDERS.ERRORS.NOT_FOUND, {
          provider: providerKey,
        }),
      );
    }
    return provider;
  }

  /** Available provider keys (for /health and diagnostics). */
  available(): string[] {
    const keys: string[] = [];
    for (const key in this.providers) {
      keys.push(key);
    }
    return keys;
  }
}
