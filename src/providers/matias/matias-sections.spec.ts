import { Customer } from '../domain/customer';
import { InvoiceItem } from '../domain/invoice-item';
import { PaymentDetail } from '../domain/payment-detail';
import { Tax } from '../domain/tax';
import { MatiasProviderDefaults } from './matias.defaults';
import { buildCustomer, buildLines, buildPayments } from './matias-sections';

const defaults = new MatiasProviderDefaults({
  countryId: '45',
  cityId: '836',
  identityDocumentId: '3',
  typeOrganizationId: 2,
  taxRegimeId: 2,
  taxLevelId: 5,
  postalCode: '110111',
  quantityUnitsId: '1093',
  typeItemIdentificationsId: '4',
  referencePriceId: '1',
  paymentMethodId: 1,
  meansPaymentId: 10,
  taxIdMap: { '01': '1' },
  defaultTaxId: '1',
});

describe('buildCustomer (pure)', () => {
  it('passes through numeric country/city and applies sandbox defaults', () => {
    const customer = new Customer({
      identification: '1063279307',
      company: 'ACME',
      email: 'ana@example.com',
      municipalityCode: '11001',
      countryCode: '169',
      legalOrganizationCode: '1',
    });
    const out = buildCustomer(customer, defaults);
    expect(out.country_id).toBe('169');
    expect(out.city_id).toBe('11001');
    expect(out.identity_document_id).toBe('3');
    expect(out.type_organization_id).toBe(1);
    expect(out.company_name).toBe('ACME');
    expect(out.dni).toBe('1063279307');
    expect(out.postal_code).toBe('110111');
  });

  it('falls back to defaults when country/city are non-numeric', () => {
    const customer = new Customer({
      identification: '1',
      names: 'Ana',
      countryCode: 'CO',
      municipalityCode: 'BOG',
      legalOrganizationCode: '2',
    });
    const out = buildCustomer(customer, defaults);
    expect(out.country_id).toBe('45');
    expect(out.city_id).toBe('836');
    expect(out.type_organization_id).toBe(2);
    // company_name cae a names cuando no hay company/tradeName
    expect(out.company_name).toBe('Ana');
  });

  it('uses the default organization type for unknown legal codes', () => {
    const customer = new Customer({
      identification: '1',
      company: 'X',
      legalOrganizationCode: '9',
    });
    expect(buildCustomer(customer, defaults).type_organization_id).toBe(2);
  });
});

describe('buildLines (pure)', () => {
  it('maps items to Matias lines with computed amounts', () => {
    const lines = buildLines(
      [
        new InvoiceItem({
          codeReference: 'P-1',
          name: 'Producto',
          quantity: 2,
          price: 50,
          taxes: [new Tax('01', '19.00')],
        }),
      ],
      defaults,
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      invoiced_quantity: '2',
      quantity_units_id: '1093',
      line_extension_amount: '100.00',
      description: 'Producto',
      code: 'P-1',
      price_amount: '50.00',
    });
    expect(lines[0].tax_totals[0]).toEqual({
      tax_id: '1',
      tax_amount: 19,
      taxable_amount: 100,
      percent: 19,
    });
  });

  it('honors the item unit measure code over the default', () => {
    const lines = buildLines(
      [
        new InvoiceItem({
          codeReference: 'P-2',
          name: 'Servicio',
          quantity: 1,
          price: 10,
          unitMeasureCode: '94',
          taxes: [],
        }),
      ],
      defaults,
    );
    expect(lines[0].quantity_units_id).toBe('94');
  });
});

describe('buildPayments (pure)', () => {
  it('defaults to a single cash payment for the payable amount', () => {
    const payments = buildPayments([], 119, defaults);
    expect(payments).toEqual([
      { payment_method_id: 1, means_payment_id: 10, value_paid: '119.00' },
    ]);
  });

  it('translates provided payment details', () => {
    const payments = buildPayments(
      [new PaymentDetail(2, '42', 'ref', '119.00', '2024-06-01')],
      119,
      defaults,
    );
    expect(payments[0]).toEqual({
      payment_method_id: 2,
      means_payment_id: 42,
      value_paid: '119.00',
      payment_due_date: '2024-06-01',
    });
  });

  it('falls back to defaults when a detail lacks numeric means/amount', () => {
    const payments = buildPayments(
      [new PaymentDetail(undefined, 'EFECTIVO')],
      119,
      defaults,
    );
    expect(payments[0]).toMatchObject({
      payment_method_id: 1,
      means_payment_id: 10,
      value_paid: '119.00',
    });
  });
});
