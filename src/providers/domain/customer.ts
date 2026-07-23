/**
 * Cliente (adquirente) de una factura. Modelo de dominio OO agnóstico del
 * proveedor: estado encapsulado y expuesto por getters. La identificación es
 * obligatoria; el resto de campos son opcionales según el tipo de persona.
 */
export class Customer {
  private readonly _identification: string;
  private readonly _identificationDocumentCode?: string;
  private readonly _dv?: string;
  private readonly _names?: string;
  private readonly _company?: string;
  private readonly _tradeName?: string;
  private readonly _email?: string;
  private readonly _phone?: string;
  private readonly _address?: string;
  private readonly _legalOrganizationCode?: string;
  private readonly _tributeCode?: string;
  private readonly _countryCode?: string;
  private readonly _municipalityCode?: string;

  constructor(params: {
    identification: string;
    identificationDocumentCode?: string;
    dv?: string;
    names?: string;
    company?: string;
    tradeName?: string;
    email?: string;
    phone?: string;
    address?: string;
    legalOrganizationCode?: string;
    tributeCode?: string;
    countryCode?: string;
    municipalityCode?: string;
  }) {
    this._identification = params.identification;
    this._identificationDocumentCode = params.identificationDocumentCode;
    this._dv = params.dv;
    this._names = params.names;
    this._company = params.company;
    this._tradeName = params.tradeName;
    this._email = params.email;
    this._phone = params.phone;
    this._address = params.address;
    this._legalOrganizationCode = params.legalOrganizationCode;
    this._tributeCode = params.tributeCode;
    this._countryCode = params.countryCode;
    this._municipalityCode = params.municipalityCode;
  }

  get identification(): string {
    return this._identification;
  }

  /** Código del tipo de documento (p. ej. "13" cédula, "31" NIT). */
  get identificationDocumentCode(): string | undefined {
    return this._identificationDocumentCode;
  }

  get dv(): string | undefined {
    return this._dv;
  }

  /** Nombres (persona natural). */
  get names(): string | undefined {
    return this._names;
  }

  get company(): string | undefined {
    return this._company;
  }

  get tradeName(): string | undefined {
    return this._tradeName;
  }

  get email(): string | undefined {
    return this._email;
  }

  get phone(): string | undefined {
    return this._phone;
  }

  get address(): string | undefined {
    return this._address;
  }

  /** "1" = persona jurídica, "2" = persona natural. */
  get legalOrganizationCode(): string | undefined {
    return this._legalOrganizationCode;
  }

  /** Código de tributo (p. ej. "01" IVA, "ZZ" no aplica). */
  get tributeCode(): string | undefined {
    return this._tributeCode;
  }

  /** Código de país (p. ej. "CO"). */
  get countryCode(): string | undefined {
    return this._countryCode;
  }

  /** Código DIAN de municipio (p. ej. "11001" Bogotá). */
  get municipalityCode(): string | undefined {
    return this._municipalityCode;
  }
}
