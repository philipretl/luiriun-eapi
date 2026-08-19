import { MatiasProviderDefaults } from './matias.defaults';

const defaults = new MatiasProviderDefaults({
  countryId: '45',
  cityId: '836',
  identityDocumentId: '3',
  typeOrganizationId: 2,
  taxRegimeId: 2,
  taxLevelId: 5,
  quantityUnitsId: '1093',
  typeItemIdentificationsId: '4',
  referencePriceId: '1',
  paymentMethodId: 1,
  meansPaymentId: 10,
  taxIdMap: { '01': '1', '04': '4' },
  defaultTaxId: '1',
});

describe('MatiasProviderDefaults', () => {
  it('is frozen (immutable value object)', () => {
    expect(Object.isFrozen(defaults)).toBe(true);
  });

  describe('taxIdByCode', () => {
    it('maps a known DIAN code to its Matias tax_id', () => {
      expect(defaults.taxIdByCode('01')).toBe('1');
      expect(defaults.taxIdByCode('04')).toBe('4');
    });

    it('passes through an unmapped but numeric code', () => {
      expect(defaults.taxIdByCode('7')).toBe('7');
    });

    it('falls back to the default tax_id for a non-numeric unmapped code', () => {
      expect(defaults.taxIdByCode('ZZ')).toBe('1');
    });
  });

  describe('fromConfig', () => {
    it('derives the value object from the Matias config', () => {
      const cfg = {
        defaultCountryId: '45',
        defaultCityId: '836',
        defaultIdentityDocumentId: '3',
        defaultTypeOrganizationId: 2,
        defaultTaxRegimeId: 2,
        defaultTaxLevelId: 5,
        defaultPostalCode: '110111',
        defaultQuantityUnitsId: '1093',
        defaultTypeItemIdentificationsId: '4',
        defaultReferencePriceId: '1',
        defaultPaymentMethodId: 1,
        defaultMeansPaymentId: 10,
        taxIdMap: { '01': '1' },
        defaultTaxId: '1',
      } as unknown as Parameters<typeof MatiasProviderDefaults.fromConfig>[0];

      const out = MatiasProviderDefaults.fromConfig(cfg);
      expect(out.countryId).toBe('45');
      expect(out.postalCode).toBe('110111');
      expect(out.taxIdByCode('01')).toBe('1');
    });
  });
});
