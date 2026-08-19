import { readMatiasResponse } from './matias-response.reader';
import { readMatiasCreditNoteResponse } from './matias-credit-note.reader';
import { MatiasDocumentResponse } from './matias.types';

describe('readMatiasResponse', () => {
  it('reads CUFE, number and download URLs defensively', () => {
    const raw: MatiasDocumentResponse = {
      success: true,
      message: 'El documento ha sido procesado por la DIAN.',
      XmlDocumentKey: 'CUFE-64hash',
      number: 'FEV2002',
      pdf: { url: 'https://matias/pdf/FEV2002' },
      qr: { url: 'https://matias/qr/FEV2002' },
      AttachedDocument: { url: 'https://matias/xml/FEV2002' },
      response: {
        StatusCode: '00',
        StatusDescription: 'Procesado Correctamente.',
      },
    };

    const result = readMatiasResponse(raw);
    expect(result.providerBillNumber).toBe('FEV2002');
    expect(result.cufe).toBe('CUFE-64hash');
    expect(result.pdfUrl).toBe('https://matias/pdf/FEV2002');
    expect(result.xmlUrl).toBe('https://matias/xml/FEV2002');
    expect(result.qrUrl).toBe('https://matias/qr/FEV2002');
    expect(result.raw).toBe(raw);
    expect(Object.isFrozen(result)).toBe(true);
  });
});

describe('readMatiasCreditNoteResponse', () => {
  it('reads the CUDE from XmlDocumentKey', () => {
    const raw: MatiasDocumentResponse = {
      success: true,
      XmlDocumentKey: 'CUDE-hash',
      number: 'NC214',
      pdf: { url: 'https://matias/pdf/NC214' },
    };
    const result = readMatiasCreditNoteResponse(raw);
    expect(result.creditNoteNumber).toBe('NC214');
    expect(result.cude).toBe('CUDE-hash');
    expect(result.pdfUrl).toBe('https://matias/pdf/NC214');
  });
});
