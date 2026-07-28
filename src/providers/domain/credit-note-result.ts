/**
 * Resultado canónico de la emisión de una **nota crédito** ante un
 * proveedor/DIAN.
 *
 * «ValueObject» {immutable} — objeto de **valor sin identidad** (Criterio 1.1):
 * se construye una sola vez a partir de sus propiedades y no muta después
 * (`Object.freeze`). El adaptador lo produce con
 * {@link readFactusCreditNoteResponse} (función pura) y el resto del sistema lo
 * consume por propiedades de solo lectura. A diferencia de la factura, el
 * documento se identifica por su número de nota crédito y su **CUDE** (no CUFE).
 */
export interface CreditNoteResultProps {
  creditNoteNumber?: string;
  cude?: string;
  qrUrl?: string;
  publicUrl?: string;
  pdfUrl?: string;
  xmlUrl?: string;
  raw?: unknown;
}

export class CreditNoteResult {
  readonly creditNoteNumber?: string;
  readonly cude?: string;
  readonly qrUrl?: string;
  readonly publicUrl?: string;
  readonly pdfUrl?: string;
  readonly xmlUrl?: string;
  /** Respuesta cruda del proveedor (para auditoría/persistencia). */
  readonly raw: unknown;

  constructor(props: CreditNoteResultProps = {}) {
    this.creditNoteNumber = props.creditNoteNumber;
    this.cude = props.cude;
    this.qrUrl = props.qrUrl;
    this.publicUrl = props.publicUrl;
    this.pdfUrl = props.pdfUrl;
    this.xmlUrl = props.xmlUrl;
    this.raw = props.raw ?? null;
    Object.freeze(this);
  }
}
