import { Invoice } from '../domain/invoice.entity';
import {
  FactusCustomer,
  FactusItem,
  FactusPaymentDetail,
} from './factus.types';

/**
 * Secciones puras compartidas de la traducción dominio → Factus v2.
 *
 * «module» «pure» (M4) — Estas sub-funciones son referencialmente transparentes
 * y **reutilizadas** tanto por `buildFactusRequest` (factura) como por
 * `buildFactusCreditNoteRequest` (nota crédito): cliente, ítems y medios de pago
 * comparten exactamente la misma forma en ambos documentos, así que el mapeo
 * vive una sola vez (Criterio 3.1, modularidad). Cada builder específico compone
 * estas secciones y añade solo sus campos de cabecera propios.
 */

/** «pure» — número → cadena con 2 decimales y fallback DIAN. */
export const fmt = (value: number | undefined, fallback: number): string =>
  (value ?? fallback).toFixed(2);

/** «pure» */
export const buildCustomer = (
  customer: Invoice['customer'],
): FactusCustomer => ({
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
export const buildItems = (items: Invoice['items']): FactusItem[] =>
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

/** «pure» — Regla de negocio R1: por defecto contado/efectivo. */
export const buildPaymentDetails = (
  details: Invoice['paymentDetails'],
): FactusPaymentDetail[] =>
  details.length === 0
    ? [{ payment_form: 1, payment_method_code: '10' }]
    : details.map((payment) => ({
        payment_form: payment.paymentForm ?? 1,
        payment_method_code: payment.paymentMethodCode ?? '10',
        reference_code: payment.referenceCode,
        amount: payment.amount,
        due_date: payment.dueDate,
      }));
