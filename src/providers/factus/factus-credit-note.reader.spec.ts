import { readFactusCreditNoteResponse } from './factus-credit-note.reader';

describe('readFactusCreditNoteResponse (v2)', () => {
  it('reads the credit note from data.* (NOT data.bill, which is the referenced invoice)', () => {
    // Forma real de la respuesta de Factus (POST /v2/credit-notes/validate):
    // los datos propios de la NC están en data.*; data.bill es la factura corregida.
    const result = readFactusCreditNoteResponse({
      status: 'Created',
      data: {
        bill: {
          cufe: '7a7489ba-cufe-de-la-factura',
          number: 'SETP990002519', // <- factura referenciada, NO la NC
        },
        number: 'CRTE333', // <- número propio de la nota crédito
        cude: '581f2b51-cude-de-la-nc',
        links: {
          qr: 'https://catalogo-vpfe-hab.dian.gov.co/document/searchqr?documentkey=581f2b51',
          public_url:
            'https://app-sandbox.factus.com.co/documents/credit-notes/b3be6e6a',
        },
      },
    });

    expect(result.creditNoteNumber).toBe('CRTE333');
    expect(result.cude).toBe('581f2b51-cude-de-la-nc');
    expect(result.qrUrl).toBe(
      'https://catalogo-vpfe-hab.dian.gov.co/document/searchqr?documentkey=581f2b51',
    );
    expect(result.publicUrl).toBe(
      'https://app-sandbox.factus.com.co/documents/credit-notes/b3be6e6a',
    );
    // pdf/xml no vienen en la respuesta; los construye el provider por número.
    expect(result.pdfUrl).toBeUndefined();
  });
});
