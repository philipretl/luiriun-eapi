import { readFactusResponse } from './factus-response.reader';

describe('readFactusResponse (v2)', () => {
  it('reads the Factus response defensively (data.bill.*)', () => {
    const result = readFactusResponse({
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
    const result = readFactusResponse({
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
