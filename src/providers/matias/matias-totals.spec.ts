import { InvoiceItem } from '../domain/invoice-item';
import { Tax } from '../domain/tax';
import { MatiasLine } from './matias.types';
import {
  aggregateTaxTotals,
  legalMonetaryTotals,
  lineExtension,
  lineTaxTotals,
  round2,
} from './matias-totals';

const item = (params: {
  quantity?: number;
  price?: number;
  discountRate?: number;
  taxes?: Tax[];
}): InvoiceItem =>
  new InvoiceItem({
    codeReference: 'P-1',
    name: 'Producto',
    quantity: params.quantity ?? 1,
    price: params.price ?? 0,
    discountRate: params.discountRate,
    taxes: params.taxes ?? [],
  });

const line = (
  extension: string,
  taxes: MatiasLine['tax_totals'],
): MatiasLine =>
  ({
    line_extension_amount: extension,
    tax_totals: taxes,
  }) as MatiasLine;

describe('matias-totals (pure)', () => {
  describe('round2', () => {
    it('rounds to two decimals with banker-style epsilon guard', () => {
      expect(round2(17.104999999)).toBe(17.1);
      expect(round2(0.1 + 0.2)).toBe(0.3);
      expect(round2(100)).toBe(100);
    });
  });

  describe('lineExtension', () => {
    it('computes quantity × price', () => {
      expect(lineExtension(item({ quantity: 2, price: 50 }))).toBe(100);
    });

    it('applies the discount rate before returning the base', () => {
      expect(lineExtension(item({ quantity: 2, price: 50, discountRate: 10 }))).toBe(
        90,
      );
    });

    it('treats missing quantity/price as zero', () => {
      expect(lineExtension(item({}))).toBe(0);
    });
  });

  describe('lineTaxTotals', () => {
    it('derives tax amount from the discounted base and maps the tax id', () => {
      const totals = lineTaxTotals(
        item({ quantity: 2, price: 50, taxes: [new Tax('01', '19.00')] }),
        (code) => (code === '01' ? '1' : code),
      );
      expect(totals).toEqual([
        { tax_id: '1', tax_amount: 19, taxable_amount: 100, percent: 19 },
      ]);
    });

    it('returns an empty array when the line has no taxes', () => {
      expect(lineTaxTotals(item({ quantity: 1, price: 10 }), (c) => c)).toEqual(
        [],
      );
    });

    it('coerces a non-numeric rate to 0%', () => {
      const totals = lineTaxTotals(
        item({ quantity: 1, price: 100, taxes: [new Tax('01', 'n/a')] }),
        () => '1',
      );
      expect(totals[0]).toMatchObject({ tax_amount: 0, percent: 0 });
    });
  });

  describe('aggregateTaxTotals', () => {
    it('groups by (tax_id, percent) and sums the amounts', () => {
      const lines = [
        line('100.00', [
          { tax_id: '1', tax_amount: 19, taxable_amount: 100, percent: 19 },
        ]),
        line('200.00', [
          { tax_id: '1', tax_amount: 38, taxable_amount: 200, percent: 19 },
        ]),
      ];
      expect(aggregateTaxTotals(lines)).toEqual([
        { tax_id: '1', tax_amount: 57, taxable_amount: 300, percent: 19 },
      ]);
    });

    it('keeps different rates in separate groups', () => {
      const lines = [
        line('100.00', [
          { tax_id: '1', tax_amount: 19, taxable_amount: 100, percent: 19 },
          { tax_id: '2', tax_amount: 5, taxable_amount: 100, percent: 5 },
        ]),
      ];
      expect(aggregateTaxTotals(lines)).toHaveLength(2);
    });

    it('does not mutate the source tax objects', () => {
      const source = {
        tax_id: '1',
        tax_amount: 19,
        taxable_amount: 100,
        percent: 19,
      };
      const lines = [line('100.00', [source]), line('100.00', [{ ...source }])];
      aggregateTaxTotals(lines);
      expect(source.tax_amount).toBe(19);
    });
  });

  describe('legalMonetaryTotals', () => {
    it('sums line extensions and taxes into the legal totals', () => {
      const lines = [
        line('100.00', [
          { tax_id: '1', tax_amount: 19, taxable_amount: 100, percent: 19 },
        ]),
      ];
      expect(legalMonetaryTotals(lines)).toEqual({
        line_extension_amount: '100.00',
        tax_exclusive_amount: '100.00',
        tax_inclusive_amount: '119.00',
        payable_amount: 119,
      });
    });

    it('handles a document with no taxes', () => {
      const lines = [line('50.00', [])];
      expect(legalMonetaryTotals(lines)).toMatchObject({
        tax_inclusive_amount: '50.00',
        payable_amount: 50,
      });
    });
  });
});
