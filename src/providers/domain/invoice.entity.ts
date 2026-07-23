import { CreateInvoiceDto } from '../../invoices/dto/create-invoice.dto';
import { Customer } from './customer';
import { InvoiceItem } from './invoice-item';
import { PaymentDetail } from './payment-detail';
import { Tax } from './tax';

/**
 * Factura canónica (agnóstica del proveedor) como **entidad de dominio OO**.
 *
 * Tiene identidad y ciclo de vida (el rango de numeración se fija tras
 * resolverlo), agrupa a su cliente, ítems y detalles de pago como objetos, y
 * expone su estado por getters. La construcción desde el DTO de transporte se
 * hace con la factoría {@link Invoice.fromDto}, de forma imperativa.
 *
 * Cada adaptador de proveedor traduce esta entidad a su propio formato (ver
 * `FactusRequestBuilder`). El dominio no conoce a ningún proveedor.
 */
export class Invoice {
  private readonly _tenantId: string;
  private readonly _referenceCode: string;
  private readonly _document?: string;
  private _numberingRangeId?: number;
  private readonly _operationType?: string;
  private readonly _sendEmail?: boolean;
  private readonly _observation?: string;
  private readonly _paymentDetails: PaymentDetail[];
  private readonly _customer: Customer;
  private readonly _items: InvoiceItem[];

  constructor(params: {
    tenantId: string;
    referenceCode: string;
    customer: Customer;
    items: InvoiceItem[];
    paymentDetails: PaymentDetail[];
    document?: string;
    numberingRangeId?: number;
    operationType?: string;
    sendEmail?: boolean;
    observation?: string;
  }) {
    this._tenantId = params.tenantId;
    this._referenceCode = params.referenceCode;
    this._customer = params.customer;
    this._items = params.items;
    this._paymentDetails = params.paymentDetails;
    this._document = params.document;
    this._numberingRangeId = params.numberingRangeId;
    this._operationType = params.operationType;
    this._sendEmail = params.sendEmail;
    this._observation = params.observation;
  }

  /**
   * Construye la entidad de dominio a partir del DTO de transporte,
   * imperativamente: recorre ítems (y sus impuestos) y detalles de pago con
   * bucles y va instanciando los objetos del grafo.
   */
  static fromDto(dto: CreateInvoiceDto): Invoice {
    const customer = new Customer({
      identification: dto.customer.identification,
      identificationDocumentCode: dto.customer.identificationDocumentCode,
      dv: dto.customer.dv,
      names: dto.customer.names,
      company: dto.customer.company,
      tradeName: dto.customer.tradeName,
      email: dto.customer.email,
      phone: dto.customer.phone,
      address: dto.customer.address,
      legalOrganizationCode: dto.customer.legalOrganizationCode,
      tributeCode: dto.customer.tributeCode,
      countryCode: dto.customer.countryCode,
      municipalityCode: dto.customer.municipalityCode,
    });

    const items: InvoiceItem[] = [];
    for (const itemDto of dto.items) {
      const taxes: Tax[] = [];
      if (itemDto.taxes) {
        for (const taxDto of itemDto.taxes) {
          taxes.push(new Tax(taxDto.code, taxDto.rate));
        }
      }
      items.push(
        new InvoiceItem({
          codeReference: itemDto.codeReference,
          name: itemDto.name,
          quantity: itemDto.quantity,
          price: itemDto.price,
          discountRate: itemDto.discountRate,
          unitMeasureCode: itemDto.unitMeasureCode,
          standardCode: itemDto.standardCode,
          taxes,
        }),
      );
    }

    const paymentDetails: PaymentDetail[] = [];
    if (dto.paymentDetails) {
      for (const paymentDto of dto.paymentDetails) {
        paymentDetails.push(
          new PaymentDetail(
            paymentDto.paymentForm,
            paymentDto.paymentMethodCode,
            paymentDto.referenceCode,
            paymentDto.amount,
            paymentDto.dueDate,
          ),
        );
      }
    }

    return new Invoice({
      tenantId: dto.tenantId,
      referenceCode: dto.referenceCode,
      customer,
      items,
      paymentDetails,
      document: dto.document,
      numberingRangeId: dto.numberingRangeId,
      operationType: dto.operationType,
      sendEmail: dto.sendEmail,
      observation: dto.observation,
    });
  }

  /** Fija el rango de numeración una vez resuelto por el proveedor. */
  setNumberingRange(numberingRangeId: number): void {
    this._numberingRangeId = numberingRangeId;
  }

  get tenantId(): string {
    return this._tenantId;
  }

  get referenceCode(): string {
    return this._referenceCode;
  }

  /** Tipo de documento (p. ej. "01" factura de venta). */
  get document(): string | undefined {
    return this._document;
  }

  get numberingRangeId(): number | undefined {
    return this._numberingRangeId;
  }

  /** Tipo de operación (p. ej. "10" estándar). */
  get operationType(): string | undefined {
    return this._operationType;
  }

  get sendEmail(): boolean | undefined {
    return this._sendEmail;
  }

  get observation(): string | undefined {
    return this._observation;
  }

  get customer(): Customer {
    return this._customer;
  }

  get items(): InvoiceItem[] {
    return this._items;
  }

  get paymentDetails(): PaymentDetail[] {
    return this._paymentDetails;
  }
}
