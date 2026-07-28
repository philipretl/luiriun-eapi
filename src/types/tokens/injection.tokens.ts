/**
 * Injection tokens for Dependency Inversion (same pattern as luriun-api).
 * Services inject interfaces via these tokens, never concrete classes.
 */
export const INVOICE_REPOSITORY_TOKEN = Symbol('INVOICE_REPOSITORY_TOKEN');
export const CREDIT_NOTE_REPOSITORY_TOKEN = Symbol(
  'CREDIT_NOTE_REPOSITORY_TOKEN',
);
export const INVOICE_EVENT_REPOSITORY_TOKEN = Symbol(
  'INVOICE_EVENT_REPOSITORY_TOKEN',
);
export const PROVIDER_CATALOG_REPOSITORY_TOKEN = Symbol(
  'PROVIDER_CATALOG_REPOSITORY_TOKEN',
);

/** Record<string, ProviderCapabilities> injected into the InvoiceProviderContext. */
export const INVOICE_PROVIDERS_TOKEN = Symbol('INVOICE_PROVIDERS_TOKEN');

export const INVOICE_MAPPER_TOKEN = Symbol('INVOICE_MAPPER_TOKEN');

/** NamedReaction[] injected into the InvoiceEventsSubject (Observer pattern con HOF). */
export const INVOICE_OBSERVERS_TOKEN = Symbol('INVOICE_OBSERVERS_TOKEN');
