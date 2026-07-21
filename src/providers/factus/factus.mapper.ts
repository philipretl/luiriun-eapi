import { Injectable } from '@nestjs/common';
import { CanonicalInvoice, CanonicalIssueResult } from '../provider.interface';
import { FactusBillRequest, FactusBillResponse } from './factus.types';

/**
 * Translates between the canonical model (provider-agnostic) and Factus's
 * specific **v2** format, in both directions.
 */
@Injectable()
export class FactusMapper {
  private num(v: number | undefined, fallback = 0): string {
    return (v ?? fallback).toFixed(2);
  }

  toFactusRequest(input: CanonicalInvoice): FactusBillRequest {
    const c = input.customer;
    return {
      reference_code: input.referenceCode,
      document: input.document ?? '01',
      numbering_range_id: input.numberingRangeId ?? 0,
      operation_type: input.operationType ?? '10',
      // By default Factus sends the official email (with PDF/XML) to the CUSTOMER.
      // The email to the SELLER is handled separately by our Observer.
      send_email: input.sendEmail ?? true,
      observation: input.observation,
      payment_details: (input.paymentDetails?.length
        ? input.paymentDetails
        : [{ paymentForm: 1, paymentMethodCode: '10' }]
      ).map((p) => ({
        payment_form: p.paymentForm ?? 1,
        payment_method_code: p.paymentMethodCode ?? '10',
        reference_code: p.referenceCode,
        amount: p.amount,
        due_date: p.dueDate,
      })),
      customer: {
        identification_document_code: c.identificationDocumentCode,
        identification: c.identification,
        dv: c.dv,
        names: c.names,
        company: c.company,
        trade_name: c.tradeName,
        address: c.address,
        email: c.email,
        phone: c.phone,
        legal_organization_code: c.legalOrganizationCode,
        tribute_code: c.tributeCode,
        country_code: c.countryCode ?? 'CO',
        municipality_code: c.municipalityCode,
      },
      items: input.items.map((item) => ({
        code_reference: item.codeReference,
        name: item.name,
        quantity: this.num(item.quantity, 1),
        discount_rate: this.num(item.discountRate, 0),
        price: this.num(item.price, 0),
        unit_measure_code: item.unitMeasureCode ?? '94',
        standard_code: item.standardCode ?? '999',
        taxes: item.taxes ?? [],
      })),
    };
  }

  /**
   * Reads the Factus response defensively: the fields may arrive
   * under `data.bill.*` or `data.*` depending on the endpoint/version.
   */
  toCanonicalResult(response: FactusBillResponse): CanonicalIssueResult {
    const data = response.data ?? {};
    const bill = (data.bill ?? data) as Record<string, unknown>;

    const str = (v: unknown): string | undefined =>
      v === undefined || v === null ? undefined : String(v);

    // Factus nests QR/public URLs under `links`; fall back to the top level
    // in case a different endpoint/version returns them flat.
    const links = (bill.links ?? {}) as Record<string, unknown>;

    return {
      providerBillNumber: str(bill.number) ?? str(bill.name),
      cufe: str(bill.cufe) ?? str(bill.cude),
      qrUrl: str(links.qr) ?? str(bill.qr) ?? str(bill.qr_image),
      publicUrl:
        str(links.public_url) ?? str(bill.public_url) ?? str(bill.validation_url),
      pdfUrl: str(links.pdf_url) ?? str(bill.pdf_url),
      xmlUrl: str(links.xml_url) ?? str(bill.xml_url),
      raw: response,
    };
  }
}
