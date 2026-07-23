/**
 * Estado canónico de un documento consultado a un proveedor/DIAN. Objeto de
 * dominio OO con estado encapsulado, expuesto por getters.
 */
export class InvoiceStatusResult {
  private readonly _providerBillNumber: string;
  private readonly _status: string;
  private readonly _raw: unknown;

  constructor(providerBillNumber: string, status: string, raw: unknown) {
    this._providerBillNumber = providerBillNumber;
    this._status = status;
    this._raw = raw;
  }

  get providerBillNumber(): string {
    return this._providerBillNumber;
  }

  get status(): string {
    return this._status;
  }

  get raw(): unknown {
    return this._raw;
  }
}
