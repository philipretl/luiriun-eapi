import { BadRequestException } from '@nestjs/common';
import { InvoiceProviderContext } from './provider.context';
import { IInvoiceProvider } from './provider.interface';

describe('InvoiceProviderContext (Strategy)', () => {
  const i18nMock = { translate: jest.fn() } as never;

  const fakeFactus = { key: 'factus' } as IInvoiceProvider;

  it('resolves a registered provider by key (case-insensitive)', () => {
    const ctx = new InvoiceProviderContext({ factus: fakeFactus }, i18nMock);
    expect(ctx.resolve('FACTUS')).toBe(fakeFactus);
    expect(ctx.available()).toEqual(['factus']);
  });

  it('throws BadRequest (i18n) for an unknown provider', () => {
    const ctx = new InvoiceProviderContext({}, i18nMock);
    expect(() => ctx.resolve('unknown')).toThrow(BadRequestException);
  });
});
