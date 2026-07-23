import { Invoice } from '../domain/invoice.entity';
import {
  FactusBillRequest,
  FactusCustomer,
  FactusItem,
  FactusItemTax,
  FactusPaymentDetail,
} from './factus.types';

/**
 * Traduce la entidad de dominio {@link Invoice} al formato **v2** de Factus, de
 * forma **imperativa**: arma la petición sección por sección con métodos
 * privados y bucles `for`, aplicando aquí los valores por defecto propios del
 * payload de Factus/DIAN. Se instancia por petición (no es un singleton).
 */
export class FactusRequestBuilder {
  private readonly invoice: Invoice;

  constructor(invoice: Invoice) {
    this.invoice = invoice;
  }

  build(): FactusBillRequest {
    const request: FactusBillRequest = {
      reference_code: this.invoice.referenceCode,
      document: this.invoice.document ?? '01',
      numbering_range_id: this.invoice.numberingRangeId ?? 0,
      operation_type: this.invoice.operationType ?? '10',
      // Por defecto Factus envía el correo oficial (con PDF/XML) al CLIENTE.
      // El correo al VENDEDOR lo maneja aparte nuestro Observer.
      send_email: this.invoice.sendEmail ?? true,
      observation: this.invoice.observation,
      payment_details: this.buildPaymentDetails(),
      customer: this.buildCustomer(),
      items: this.buildItems(),
    };
    return request;
  }

  private buildCustomer(): FactusCustomer {
    const customer = this.invoice.customer;
    return {
      identification_document_code: customer.identificationDocumentCode,
      identification: customer.identification,
      dv: customer.dv,
      names: customer.names,
      company: customer.company,
      trade_name: customer.tradeName,
      address: customer.address,
      email: customer.email,
      phone: customer.phone,
      legal_organization_code: customer.legalOrganizationCode,
      tribute_code: customer.tributeCode,
      country_code: customer.countryCode ?? 'CO',
      municipality_code: customer.municipalityCode,
    };
  }

  private buildItems(): FactusItem[] {
    const items: FactusItem[] = [];
    for (const item of this.invoice.items) {
      const taxes: FactusItemTax[] = [];
      for (const tax of item.taxes) {
        taxes.push({ code: tax.code, rate: tax.rate });
      }
      items.push({
        code_reference: item.codeReference,
        name: item.name,
        quantity: this.formatNumber(item.quantity, 1),
        discount_rate: this.formatNumber(item.discountRate, 0),
        price: this.formatNumber(item.price, 0),
        unit_measure_code: item.unitMeasureCode ?? '94',
        standard_code: item.standardCode ?? '999',
        taxes,
      });
    }
    return items;
  }

  private buildPaymentDetails(): FactusPaymentDetail[] {
    const details: FactusPaymentDetail[] = [];
    if (this.invoice.paymentDetails.length === 0) {
      // Por defecto: contado/efectivo.
      details.push({ payment_form: 1, payment_method_code: '10' });
      return details;
    }
    for (const payment of this.invoice.paymentDetails) {
      details.push({
        payment_form: payment.paymentForm ?? 1,
        payment_method_code: payment.paymentMethodCode ?? '10',
        reference_code: payment.referenceCode,
        amount: payment.amount,
        due_date: payment.dueDate,
      });
    }
    return details;
  }

  private formatNumber(value: number | undefined, fallback: number): string {
    return (value ?? fallback).toFixed(2);
  }
}
