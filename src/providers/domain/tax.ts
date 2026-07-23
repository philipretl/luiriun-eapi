/**
 * Impuesto de una línea de la factura (modelo de dominio OO, agnóstico del
 * proveedor). Encapsula el código DIAN y la tarifa; expone su estado por getters.
 */
export class Tax {
  private readonly _code: string;
  private readonly _rate: string;

  constructor(code: string, rate: string) {
    this._code = code;
    this._rate = rate;
  }

  /** Código DIAN del tributo (p. ej. "01" = IVA). */
  get code(): string {
    return this._code;
  }

  /** Tarifa como cadena (p. ej. "19.00"). */
  get rate(): string {
    return this._rate;
  }
}
