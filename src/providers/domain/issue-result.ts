/**
 * Resultado canónico de la emisión de una factura ante un proveedor/DIAN.
 *
 * «ValueObject» {immutable} — objeto de **valor sin identidad** (Criterio 1.1):
 * se construye una sola vez a partir de sus propiedades y no muta después. El
 * adaptador lo produce con {@link readFactusResponse} (función pura) y el resto
 * del sistema lo consume por propiedades de solo lectura.
 */
export interface IssueResultProps {
  providerBillNumber?: string;
  cufe?: string;
  qrUrl?: string;
  publicUrl?: string;
  pdfUrl?: string;
  xmlUrl?: string;
  raw?: unknown;
}

export class IssueResult {
  readonly providerBillNumber?: string;
  readonly cufe?: string;
  readonly qrUrl?: string;
  readonly publicUrl?: string;
  readonly pdfUrl?: string;
  readonly xmlUrl?: string;
  /** Respuesta cruda del proveedor (para auditoría/persistencia). */
  readonly raw: unknown;

  constructor(props: IssueResultProps = {}) {
    this.providerBillNumber = props.providerBillNumber;
    this.cufe = props.cufe;
    this.qrUrl = props.qrUrl;
    this.publicUrl = props.publicUrl;
    this.pdfUrl = props.pdfUrl;
    this.xmlUrl = props.xmlUrl;
    this.raw = props.raw ?? null;
    Object.freeze(this);
  }
}
