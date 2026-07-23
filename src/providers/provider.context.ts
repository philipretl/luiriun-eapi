import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import { ProviderCapabilities } from './provider.interface';
import { INVOICE_PROVIDERS_TOKEN } from '../types/tokens/injection.tokens';
import { createI18nMessage } from '../common/helpers/exception.message.helper';
import { TRANSLATION_KEYS } from '../i18n/translation.keys.const';

/**
 * Selector del álgebra de proveedores (M1): recibe un
 * Record<string, ProviderCapabilities> vía token de inyección y resuelve las
 * capacidades del proveedor por clave, lanzando un error i18n si no existe. Las
 * operaciones se aplican con las funciones de `provider.operations.ts`.
 */
@Injectable()
export class InvoiceProviderContext {
  constructor(
    @Inject(INVOICE_PROVIDERS_TOKEN)
    private readonly providers: Record<string, ProviderCapabilities>,
    private readonly i18n: I18nService,
  ) {}

  resolve(providerKey: string): ProviderCapabilities {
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
