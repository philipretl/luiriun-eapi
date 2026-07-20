import { i18nValidationMessage } from 'nestjs-i18n';

/**
 * Helper to build i18n exception messages consistently.
 * luriun-api convention: no hardcoded strings in a `throw`.
 *
 * @example throw new BadRequestException(createI18nMessage(KEY.X, { name }))
 */
export function createI18nMessage(
  key: string,
  args?: Record<string, unknown>,
): string {
  return i18nValidationMessage(key, args) as unknown as string;
}
