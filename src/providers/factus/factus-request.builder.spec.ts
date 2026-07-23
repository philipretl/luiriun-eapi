import { FactusRequestBuilder } from './factus-request.builder';
import { Invoice } from '../domain/invoice.entity';
import { CreateInvoiceDto } from '../../invoices/dto/create-invoice.dto';

describe('FactusRequestBuilder (v2)', () => {
  const dto: CreateInvoiceDto = {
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

  it('maps the domain invoice → Factus v2 payload with defaults', () => {
    const req = new FactusRequestBuilder(Invoice.fromDto(dto)).build();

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
});
