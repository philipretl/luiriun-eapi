/**
 * Resultado canónico de la emisión de una factura ante un proveedor/DIAN.
 * Objeto de dominio OO con estado encapsulado: el adaptador lo construye
 * imperativamente vía setters (ver `FactusResponseReader`) y el resto del
 * sistema lo consume por getters.
 */
export class IssueResult {
  private _providerBillNumber?: string;
  private _cufe?: string;
  private _qrUrl?: string;
  private _publicUrl?: string;
  private _pdfUrl?: string;
  private _xmlUrl?: string;
  private _raw: unknown = null;

  setProviderBillNumber(value: string | undefined): void {
    this._providerBillNumber = value;
  }

  setCufe(value: string | undefined): void {
    this._cufe = value;
  }

  setQrUrl(value: string | undefined): void {
    this._qrUrl = value;
  }

  setPublicUrl(value: string | undefined): void {
    this._publicUrl = value;
  }

  setPdfUrl(value: string | undefined): void {
    this._pdfUrl = value;
  }

  setXmlUrl(value: string | undefined): void {
    this._xmlUrl = value;
  }

  setRaw(value: unknown): void {
    this._raw = value;
  }

  get providerBillNumber(): string | undefined {
    return this._providerBillNumber;
  }

  get cufe(): string | undefined {
    return this._cufe;
  }

  get qrUrl(): string | undefined {
    return this._qrUrl;
  }

  get publicUrl(): string | undefined {
    return this._publicUrl;
  }

  get pdfUrl(): string | undefined {
    return this._pdfUrl;
  }

  get xmlUrl(): string | undefined {
    return this._xmlUrl;
  }

  /** Respuesta cruda del proveedor (para auditoría/persistencia). */
  get raw(): unknown {
    return this._raw;
  }
}
