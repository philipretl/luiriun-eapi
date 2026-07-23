import { IssueResult } from '../domain/issue-result';
import { FactusBillResponse } from './factus.types';

/**
 * Lee la respuesta de creación/validación de Factus y produce un
 * {@link IssueResult} de dominio. La lectura es **defensiva** e imperativa: los
 * campos pueden llegar bajo `data.bill.*`, `data.*` o anidados en `data.links`
 * según el endpoint/versión. Se instancia por respuesta.
 */
export class FactusResponseReader {
  private readonly response: FactusBillResponse;

  constructor(response: FactusBillResponse) {
    this.response = response;
  }

  toResult(): IssueResult {
    const bill = this.bill();
    const links = (bill.links ?? {}) as Record<string, unknown>;

    const result = new IssueResult();
    result.setProviderBillNumber(
      this.asString(bill.number) ?? this.asString(bill.name),
    );
    result.setCufe(this.asString(bill.cufe) ?? this.asString(bill.cude));
    result.setQrUrl(
      this.asString(links.qr) ??
        this.asString(bill.qr) ??
        this.asString(bill.qr_image),
    );
    result.setPublicUrl(
      this.asString(links.public_url) ??
        this.asString(bill.public_url) ??
        this.asString(bill.validation_url),
    );
    result.setPdfUrl(
      this.asString(links.pdf_url) ?? this.asString(bill.pdf_url),
    );
    result.setXmlUrl(
      this.asString(links.xml_url) ?? this.asString(bill.xml_url),
    );
    result.setRaw(this.response);
    return result;
  }

  private bill(): Record<string, unknown> {
    const data = this.response.data ?? {};
    return (data.bill ?? data) as Record<string, unknown>;
  }

  private asString(value: unknown): string | undefined {
    if (value === undefined || value === null) {
      return undefined;
    }
    return String(value);
  }
}
