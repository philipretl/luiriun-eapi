import { CreateCreditNoteDto } from '../../credit-notes/dto/create-credit-note.dto';
import { Customer } from './customer';
import { InvoiceItem } from './invoice-item';
import { PaymentDetail } from './payment-detail';
import { Tax } from './tax';

/**
 * Nota crédito canónica (agnóstica del proveedor) como **entidad de dominio OO**.
 *
 * Criterio 1.1 (identidad vs. valor): es una **entidad con identidad**
 * (`referenceCode`) y **ciclo de vida** (el rango de numeración se fija tras
 * resolverlo, `setNumberingRange`). **Reúsa** los mismos objetos de valor que la
 * factura —{@link Customer}, {@link InvoiceItem}, {@link PaymentDetail},
 * {@link Tax}— por modularidad (Criterio 3.1). A diferencia de la factura,
 * referencia el documento corregido (`billNumber`) y el **concepto de
 * corrección** DIAN (`correctionConceptCode`).
 *
 * El dominio no conoce a ningún proveedor: cada adaptador la traduce a su formato
 * (ver `buildFactusCreditNoteRequest`). Construcción desde el DTO de transporte
 * con la factoría {@link CreditNote.fromDto}, imperativa.
 */
export class CreditNote {
  private readonly _tenantId: string;
  private readonly _referenceCode: string;
  private readonly _correctionConceptCode: string;
  private readonly _customizationId?: string;
  private readonly _billNumber?: string;
  private readonly _referencedInvoiceUuid?: string;
  private readonly _referencedInvoiceDate?: string;
  private _numberingRangeId?: number;
  private readonly _sendEmail?: boolean;
  private readonly _observation?: string;
  private readonly _paymentDetails: PaymentDetail[];
  private readonly _customer?: Customer;
  private readonly _items: InvoiceItem[];

  constructor(params: {
    tenantId: string;
    referenceCode: string;
    correctionConceptCode: string;
    items: InvoiceItem[];
    paymentDetails: PaymentDetail[];
    customer?: Customer;
    customizationId?: string;
    billNumber?: string;
    referencedInvoiceUuid?: string;
    referencedInvoiceDate?: string;
    numberingRangeId?: number;
    sendEmail?: boolean;
    observation?: string;
  }) {
    this._tenantId = params.tenantId;
    this._referenceCode = params.referenceCode;
    this._correctionConceptCode = params.correctionConceptCode;
    this._customizationId = params.customizationId;
    this._billNumber = params.billNumber;
    this._referencedInvoiceUuid = params.referencedInvoiceUuid;
    this._referencedInvoiceDate = params.referencedInvoiceDate;
    this._customer = params.customer;
    this._items = params.items;
    this._paymentDetails = params.paymentDetails;
    this._numberingRangeId = params.numberingRangeId;
    this._sendEmail = params.sendEmail;
    this._observation = params.observation;
  }

  /**
   * Construye la entidad de dominio a partir del DTO de transporte,
   * imperativamente: recorre ítems (y sus impuestos) y detalles de pago con
   * bucles y va instanciando los objetos del grafo. El cliente es opcional: si
   * no se envía, Factus toma el de la factura referenciada (`billNumber`).
   */
  static fromDto(dto: CreateCreditNoteDto): CreditNote {
    const customer = dto.customer
      ? new Customer({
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
        })
      : undefined;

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

    return new CreditNote({
      tenantId: dto.tenantId,
      referenceCode: dto.referenceCode,
      correctionConceptCode: dto.correctionConceptCode,
      customizationId: dto.customizationId,
      billNumber: dto.billNumber,
      referencedInvoiceUuid: dto.referencedInvoiceUuid,
      referencedInvoiceDate: dto.referencedInvoiceDate,
      numberingRangeId: dto.numberingRangeId,
      sendEmail: dto.sendEmail,
      observation: dto.observation,
      customer,
      items,
      paymentDetails,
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

  /** Código DIAN del concepto de corrección (motivo de la nota crédito). */
  get correctionConceptCode(): string {
    return this._correctionConceptCode;
  }

  /** Tipo de operación de la nota crédito (p. ej. "20" con referencia). */
  get customizationId(): string | undefined {
    return this._customizationId;
  }

  /** Número de la factura corregida (p. ej. "SETP990002519"). */
  get billNumber(): string | undefined {
    return this._billNumber;
  }

  /**
   * CUFE de la factura corregida. Matias lo exige en `billing_reference.uuid`;
   * Factus lo resuelve del lado del proveedor y lo ignora.
   */
  get referencedInvoiceUuid(): string | undefined {
    return this._referencedInvoiceUuid;
  }

  /** Fecha (YYYY-MM-DD) de la factura corregida (Matias `billing_reference.date`). */
  get referencedInvoiceDate(): string | undefined {
    return this._referencedInvoiceDate;
  }

  get numberingRangeId(): number | undefined {
    return this._numberingRangeId;
  }

  get sendEmail(): boolean | undefined {
    return this._sendEmail;
  }

  get observation(): string | undefined {
    return this._observation;
  }

  get customer(): Customer | undefined {
    return this._customer;
  }

  get items(): InvoiceItem[] {
    return this._items;
  }

  get paymentDetails(): PaymentDetail[] {
    return this._paymentDetails;
  }
}
