/**
 * Detalle de pago de una factura (modelo de dominio OO, agnóstico del
 * proveedor). Estado encapsulado, expuesto por getters.
 */
export class PaymentDetail {
  private readonly _paymentForm?: number;
  private readonly _paymentMethodCode?: string;
  private readonly _referenceCode?: string;
  private readonly _amount?: string;
  private readonly _dueDate?: string;

  constructor(
    paymentForm?: number,
    paymentMethodCode?: string,
    referenceCode?: string,
    amount?: string,
    dueDate?: string,
  ) {
    this._paymentForm = paymentForm;
    this._paymentMethodCode = paymentMethodCode;
    this._referenceCode = referenceCode;
    this._amount = amount;
    this._dueDate = dueDate;
  }

  /** 1 = contado, 2 = crédito. */
  get paymentForm(): number | undefined {
    return this._paymentForm;
  }

  /** Código DIAN del método de pago (p. ej. "10" efectivo, "42" transferencia). */
  get paymentMethodCode(): string | undefined {
    return this._paymentMethodCode;
  }

  get referenceCode(): string | undefined {
    return this._referenceCode;
  }

  /** Monto como cadena. */
  get amount(): string | undefined {
    return this._amount;
  }

  /** Fecha de vencimiento (YYYY-MM-DD), para crédito. */
  get dueDate(): string | undefined {
    return this._dueDate;
  }
}
