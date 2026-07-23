/**
 * Typed translation keys. No `throw` uses hardcoded strings;
 * they all reference one of these keys (luriun-api convention).
 */
export const TRANSLATION_KEYS = {
  COMMON: {
    SUCCESS: {
      OK: 'common.success.ok',
    },
    ERRORS: {
      INTERNAL: 'common.errors.internal',
      UNAUTHORIZED: 'common.errors.unauthorized',
    },
  },
  PROVIDERS: {
    ERRORS: {
      NOT_FOUND: 'providers.errors.not_found',
      NOT_CONFIGURED: 'providers.errors.not_configured',
      AUTH_FAILED: 'providers.errors.auth_failed',
    },
  },
  INVOICES: {
    SUCCESS: {
      ENQUEUED: 'invoices.success.enqueued',
      FOUND: 'invoices.success.found',
      DELETED: 'invoices.success.deleted',
    },
    ERRORS: {
      NOT_FOUND: 'invoices.errors.not_found',
      DUPLICATE: 'invoices.errors.duplicate',
      CANNOT_DELETE_VALIDATED: 'invoices.errors.cannot_delete_validated',
    },
  },
  CREDIT_NOTES: {
    SUCCESS: {
      ENQUEUED: 'credit_notes.success.enqueued',
      FOUND: 'credit_notes.success.found',
    },
    ERRORS: {
      NOT_FOUND: 'credit_notes.errors.not_found',
      DUPLICATE: 'credit_notes.errors.duplicate',
    },
  },
} as const;
