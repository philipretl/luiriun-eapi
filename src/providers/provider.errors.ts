/**
 * Error thrown by a provider adapter when the upstream API responds with a
 * non-2xx status. Carries the upstream HTTP status and raw response so callers
 * (service/global filter) can map it to a proper HTTP response instead of a
 * generic 500.
 */
export class ProviderRequestError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly providerResponse?: unknown,
  ) {
    super(message);
    this.name = 'ProviderRequestError';
  }
}
