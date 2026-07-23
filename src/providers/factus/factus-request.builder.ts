import { Invoice } from '../domain/invoice.entity';
import {
  FactusBillRequest,
  FactusCustomer,
  FactusItem,
  FactusPaymentDetail,
} from './factus.types';

/**
 * Traducción de la entidad de dominio {@link Invoice} al formato **v2** de Factus.
 *
 * «module» «pure» (M4) — pipeline puro por composición de funciones: la entrada
 * es el dato (`Invoice`), no un campo de un objeto con estado. Cada sub-función
 * es referencialmente transparente y los valores por defecto DIAN se aíslan en
 * {@link applyDianDefaults}.
 */

const fmt = (value: number | undefined, fallback: number): string =>
  (value ?? fallback).toFixed(2);

/** «pure» */
const buildCustomer = (customer: Invoice['customer']): FactusCustomer => ({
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
});

/** «pure» */
const buildItems = (items: Invoice['items']): FactusItem[] =>
  items.map((item) => ({
    code_reference: item.codeReference,
    name: item.name,
    quantity: fmt(item.quantity, 1),
    discount_rate: fmt(item.discountRate, 0),
    price: fmt(item.price, 0),
    unit_measure_code: item.unitMeasureCode ?? '94',
    standard_code: item.standardCode ?? '999',
    taxes: item.taxes.map((tax) => ({ code: tax.code, rate: tax.rate })),
  }));

/** «pure» */
const buildPaymentDetails = (
  details: Invoice['paymentDetails'],
): FactusPaymentDetail[] =>
  details.length === 0
    ? // Por defecto: contado/efectivo (regla de negocio R1).
      [{ payment_form: 1, payment_method_code: '10' }]
    : details.map((payment) => ({
        payment_form: payment.paymentForm ?? 1,
        payment_method_code: payment.paymentMethodCode ?? '10',
        reference_code: payment.referenceCode,
        amount: payment.amount,
        due_date: payment.dueDate,
      }));

/**
 * «pure» — Regla de negocio R1: valores por defecto del payload DIAN/Factus,
 * aislados del armado de las secciones. Por defecto Factus envía el correo
 * oficial (con PDF/XML) al CLIENTE; el correo al VENDEDOR lo maneja el Observer.
 */
export const applyDianDefaults = (
  partial: Omit<
    FactusBillRequest,
    'document' | 'numbering_range_id' | 'operation_type' | 'send_email'
  >,
  invoice: Invoice,
): FactusBillRequest => ({
  ...partial,
  document: invoice.document ?? '01',
  numbering_range_id: invoice.numberingRangeId ?? 0,
  operation_type: invoice.operationType ?? '10',
  send_email: invoice.sendEmail ?? true,
});

/** «pure» — Invoice → FactusBillRequest por composición. */
export const buildFactusRequest = (invoice: Invoice): FactusBillRequest =>
  applyDianDefaults(
    {
      reference_code: invoice.referenceCode,
      observation: invoice.observation,
      payment_details: buildPaymentDetails(invoice.paymentDetails),
      customer: buildCustomer(invoice.customer),
      items: buildItems(invoice.items),
    },
    invoice,
  );
