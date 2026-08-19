import { MatiasConfig } from '../../config/configuration';

/**
 * «ValueObject» {immutable} — Defaults de passthrough del adaptador Matias.
 *
 * Agrupa los valores por defecto (IDs numéricos de sandbox) y la función de
 * mapeo de código de impuesto DIAN → `tax_id` de Matias, para inyectarlos en las
 * funciones puras de traducción sin acoplarlas a `ConfigService`. Se deriva una
 * sola vez desde {@link MatiasConfig} con {@link fromConfig}.
 */
export class MatiasProviderDefaults {
  readonly countryId: string;
  readonly cityId: string;
  readonly identityDocumentId: string;
  readonly typeOrganizationId: number;
  readonly taxRegimeId: number;
  readonly taxLevelId: number;
  readonly postalCode?: string;
  readonly quantityUnitsId: string;
  readonly typeItemIdentificationsId: string;
  readonly referencePriceId: string;
  readonly paymentMethodId: number;
  readonly meansPaymentId: number;
  /** Mapa código de impuesto de dominio ("01" IVA …) → tax_id numérico de Matias. */
  private readonly taxIdMap: Record<string, string>;
  private readonly defaultTaxId: string;

  constructor(props: {
    countryId: string;
    cityId: string;
    identityDocumentId: string;
    typeOrganizationId: number;
    taxRegimeId: number;
    taxLevelId: number;
    postalCode?: string;
    quantityUnitsId: string;
    typeItemIdentificationsId: string;
    referencePriceId: string;
    paymentMethodId: number;
    meansPaymentId: number;
    taxIdMap: Record<string, string>;
    defaultTaxId: string;
  }) {
    this.countryId = props.countryId;
    this.cityId = props.cityId;
    this.identityDocumentId = props.identityDocumentId;
    this.typeOrganizationId = props.typeOrganizationId;
    this.taxRegimeId = props.taxRegimeId;
    this.taxLevelId = props.taxLevelId;
    this.postalCode = props.postalCode;
    this.quantityUnitsId = props.quantityUnitsId;
    this.typeItemIdentificationsId = props.typeItemIdentificationsId;
    this.referencePriceId = props.referencePriceId;
    this.paymentMethodId = props.paymentMethodId;
    this.meansPaymentId = props.meansPaymentId;
    this.taxIdMap = props.taxIdMap;
    this.defaultTaxId = props.defaultTaxId;
    Object.freeze(this);
  }

  /** DIAN tax code → Matias tax_id; passthrough si ya es numérico; default si no. */
  taxIdByCode(code: string): string {
    if (this.taxIdMap[code]) return this.taxIdMap[code];
    if (/^\d+$/.test(code)) return code;
    return this.defaultTaxId;
  }

  static fromConfig(cfg: MatiasConfig): MatiasProviderDefaults {
    return new MatiasProviderDefaults({
      countryId: cfg.defaultCountryId,
      cityId: cfg.defaultCityId,
      identityDocumentId: cfg.defaultIdentityDocumentId,
      typeOrganizationId: cfg.defaultTypeOrganizationId,
      taxRegimeId: cfg.defaultTaxRegimeId,
      taxLevelId: cfg.defaultTaxLevelId,
      postalCode: cfg.defaultPostalCode,
      quantityUnitsId: cfg.defaultQuantityUnitsId,
      typeItemIdentificationsId: cfg.defaultTypeItemIdentificationsId,
      referencePriceId: cfg.defaultReferencePriceId,
      paymentMethodId: cfg.defaultPaymentMethodId,
      meansPaymentId: cfg.defaultMeansPaymentId,
      taxIdMap: cfg.taxIdMap,
      defaultTaxId: cfg.defaultTaxId,
    });
  }
}
