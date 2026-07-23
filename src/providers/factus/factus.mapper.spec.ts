import { FactusMapper } from './factus.mapper';
import { CanonicalInvoice } from '../provider.interface';

describe('FactusMapper (v2)', () => {
  const mapper = new FactusMapper();

  const canonical: CanonicalInvoice = {
    tenantId: 't1',
    referenceCode: 'SALE-001',
    numberingRangeId: 4,
    customer: {
      identificationDocumentCode: '31',
      identification: '123456789',
      company: 'ACME',
      email: 'ana@example.com',
      municipalityCode: '11001',
      legalOrganizationCode: '1',
      tributeCode: '01',
    },
    items: [
      {
        codeReference: 'P-1',
        name: 'Producto',
        quantity: 2,
        price: 50000,
        taxes: [{ code: '01', rate: '19.00' }],
      },
    ],
  };

  it('maps canonical → Factus v2 payload with defaults', () => {
    const req = mapper.toFactusRequest(canonical);
    expect(req.document).toBe('01');
    expect(req.operation_type).toBe('10');
    expect(req.numbering_range_id).toBe(4);
    // payment_details por defecto (contado/efectivo)
    expect(req.payment_details).toHaveLength(1);
    expect(req.payment_details[0].payment_form).toBe(1);
    expect(req.payment_details[0].payment_method_code).toBe('10');
    // customer con códigos
    expect(req.customer.identification_document_code).toBe('31');
    expect(req.customer.country_code).toBe('CO'); // default
    expect(req.customer.municipality_code).toBe('11001');
    // items: cantidades como string y taxes array
    expect(req.items[0].quantity).toBe('2.00');
    expect(req.items[0].price).toBe('50000.00');
    expect(req.items[0].unit_measure_code).toBe('94'); // default
    expect(req.items[0].standard_code).toBe('999'); // default
    expect(req.items[0].taxes).toEqual([{ code: '01', rate: '19.00' }]);
  });

  it('reads the Factus response defensively (data.bill.*)', () => {
    const result = mapper.toCanonicalResult({
      status: 'CREATED',
      data: {
        bill: {
          number: 'SETP990000001',
          cufe: 'abc123',
          qr: 'https://qr',
          public_url: 'https://factus/bill/1',
        },
      },
    });
    expect(result.providerBillNumber).toBe('SETP990000001');
    expect(result.cufe).toBe('abc123');
    expect(result.qrUrl).toBe('https://qr');
    expect(result.publicUrl).toBe('https://factus/bill/1');
  });

  it('reads QR/public URLs nested under data.links (v2 validate)', () => {
    const result = mapper.toCanonicalResult({
      status: 'Created',
      data: {
        number: 'SETP990013025',
        cufe: 'abc123',
        links: {
          qr: 'https://catalogo-vpfe-hab.dian.gov.co/document/searchqr?documentkey=abc123',
          public_url: 'https://app-sandbox.factus.com.co/documents/bills/xyz',
        },
      },
    });
    expect(result.providerBillNumber).toBe('SETP990013025');
    expect(result.cufe).toBe('abc123');
    expect(result.qrUrl).toBe(
      'https://catalogo-vpfe-hab.dian.gov.co/document/searchqr?documentkey=abc123',
    );
    expect(result.publicUrl).toBe(
      'https://app-sandbox.factus.com.co/documents/bills/xyz',
    );
  });
});
