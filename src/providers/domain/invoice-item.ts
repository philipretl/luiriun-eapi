import { Tax } from './tax';

/**
 * Línea (ítem) de una factura. Modelo de dominio OO agnóstico del proveedor:
 * agrupa sus impuestos como objetos {@link Tax} y expone su estado por getters.
 */
export class InvoiceItem {
  private readonly _codeReference: string;
  private readonly _name: string;
  private readonly _quantity: number;
  private readonly _price: number;
  private readonly _discountRate?: number;
  private readonly _unitMeasureCode?: string;
  private readonly _standardCode?: string;
  private readonly _taxes: Tax[];

  constructor(params: {
    codeReference: string;
    name: string;
    quantity: number;
    price: number;
    discountRate?: number;
    unitMeasureCode?: string;
    standardCode?: string;
    taxes: Tax[];
  }) {
    this._codeReference = params.codeReference;
    this._name = params.name;
    this._quantity = params.quantity;
    this._price = params.price;
    this._discountRate = params.discountRate;
    this._unitMeasureCode = params.unitMeasureCode;
    this._standardCode = params.standardCode;
    this._taxes = params.taxes;
  }

  get codeReference(): string {
    return this._codeReference;
  }

  get name(): string {
    return this._name;
  }

  get quantity(): number {
    return this._quantity;
  }

  get price(): number {
    return this._price;
  }

  get discountRate(): number | undefined {
    return this._discountRate;
  }

  /** Código DIAN de unidad de medida (p. ej. "94"). */
  get unitMeasureCode(): string | undefined {
    return this._unitMeasureCode;
  }

  /** Código de estándar de producto (p. ej. "999"). */
  get standardCode(): string | undefined {
    return this._standardCode;
  }

  get taxes(): Tax[] {
    return this._taxes;
  }
}
