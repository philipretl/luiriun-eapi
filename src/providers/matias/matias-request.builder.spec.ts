import {
  buildMatiasInvoiceRequest,
  MatiasNumbering,
} from './matias-request.builder';
import { buildMatiasCreditNoteRequest } from './matias-credit-note.builder';
import { MatiasProviderDefaults } from './matias.defaults';
import { Invoice } from '../domain/invoice.entity';
import { CreditNote } from '../domain/credit-note.entity';
import { CreateInvoiceDto } from '../../invoices/dto/create-invoice.dto';
import { CreateCreditNoteDto } from '../../credit-notes/dto/create-credit-note.dto';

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
  taxIdMap: { '01': '1' },
  defaultTaxId: '1',
});

const numbering: MatiasNumbering = {
  resolutionNumber: '18764074347312',
  prefix: 'FEV',
  documentNumber: '2002',
  typeDocumentId: 7,
  operationTypeId: 1,
};

const invoiceDto: CreateInvoiceDto = {
  tenantId: 't1',
  referenceCode: 'SALE-001',
  customer: {
    identificationDocumentCode: '31',
    identification: '1063279307',
    company: 'ACME',
    email: 'ana@example.com',
    municipalityCode: '11001',
    legalOrganizationCode: '1',
  },
  items: [
    {
      codeReference: 'P-1',
      name: 'Producto',
      quantity: 2,
      price: 50,
      taxes: [{ code: '01', rate: '19.00' }],
    },
  ],
};

describe('MatiasRequestBuilder (UBL 2.1)', () => {
  it('maps the domain invoice → Matias payload and computes totals', () => {
    const req = buildMatiasInvoiceRequest(
      Invoice.fromDto(invoiceDto),
      numbering,
      defaults,
      { sendEmail: true, graphicRepresentation: false },
    );

    expect(req.resolution_number).toBe('18764074347312');
    expect(req.prefix).toBe('FEV');
    expect(req.document_number).toBe('2002');
    expect(req.type_document_id).toBe(7);
    expect(req.operation_type_id).toBe(1);
    expect(req.send_email).toBe(1);
    expect(req.graphic_representation).toBe(0);

    // Cliente: passthrough + defaults
    expect(req.customer.company_name).toBe('ACME');
    expect(req.customer.dni).toBe('1063279307');
    expect(req.customer.city_id).toBe('11001'); // municipio numérico pasa tal cual
    expect(req.customer.identity_document_id).toBe('3'); // default
    expect(req.customer.type_organization_id).toBe(1); // legal → 1

    // Línea: montos calculados (2 × 50 = 100 base; IVA 19% = 19)
    expect(req.lines).toHaveLength(1);
    expect(req.lines[0].line_extension_amount).toBe('100.00');
    expect(req.lines[0].tax_totals[0]).toEqual({
      tax_id: '1',
      tax_amount: 19,
      taxable_amount: 100,
      percent: 19,
    });

    // Totales legales derivados
    expect(req.legal_monetary_totals.line_extension_amount).toBe('100.00');
    expect(req.legal_monetary_totals.tax_inclusive_amount).toBe('119.00');
    expect(req.legal_monetary_totals.payable_amount).toBe(119);

    // Pago por defecto: contado/efectivo por el total pagadero
    expect(req.payments).toHaveLength(1);
    expect(req.payments[0]).toMatchObject({
      payment_method_id: 1,
      means_payment_id: 10,
      value_paid: '119.00',
    });

    // tax_totals agregados a nivel documento
    expect(req.tax_totals).toEqual([
      { tax_id: '1', tax_amount: 19, taxable_amount: 100, percent: 19 },
    ]);
  });

  it('applies discount before tax on the line extension', () => {
    const withDiscount: CreateInvoiceDto = {
      ...invoiceDto,
      items: [{ ...invoiceDto.items[0], discountRate: 10 }],
    };
    const req = buildMatiasInvoiceRequest(
      Invoice.fromDto(withDiscount),
      numbering,
      defaults,
      { sendEmail: true, graphicRepresentation: false },
    );
    // 100 base − 10% = 90; IVA 19% de 90 = 17.10
    expect(req.lines[0].line_extension_amount).toBe('90.00');
    expect(req.lines[0].tax_totals[0].tax_amount).toBe(17.1);
    expect(req.legal_monetary_totals.tax_inclusive_amount).toBe('107.10');
  });
});

describe('MatiasCreditNoteBuilder (UBL 2.1)', () => {
  const creditNoteDto: CreateCreditNoteDto = {
    tenantId: 't1',
    referenceCode: 'NC-001',
    correctionConceptCode: '2',
    billNumber: 'FVP1',
    referencedInvoiceUuid: 'CUFE-abc',
    referencedInvoiceDate: '2024-05-24',
    customer: {
      identification: '1152440359',
      company: 'Santiago Arango',
      email: 'lws@hotmail.com',
    },
    items: [
      {
        codeReference: 'HMT83',
        name: 'TIJERA',
        quantity: 2,
        price: 50,
        taxes: [{ code: '01', rate: '19' }],
      },
    ],
  };

  it('adds billing_reference and discrepancy_response from the domain', () => {
    const req = buildMatiasCreditNoteRequest(
      CreditNote.fromDto(creditNoteDto),
      { ...numbering, prefix: 'NC', typeDocumentId: 5, operationTypeId: 12 },
      defaults,
      {
        sendEmail: false,
        graphicRepresentation: false,
        discrepancyResponseId: '2',
      },
    );

    expect(req.type_document_id).toBe(5);
    expect(req.operation_type_id).toBe(12);
    expect(req.billing_reference).toEqual({
      number: 'FVP1',
      date: '2024-05-24',
      uuid: 'CUFE-abc',
    });
    expect(req.discrepancy_response).toEqual({
      reference_id: 'FVP1',
      response_id: '2',
    });
    expect(req.legal_monetary_totals.tax_inclusive_amount).toBe('119.00');
  });
});
