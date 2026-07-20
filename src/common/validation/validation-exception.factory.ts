import { BadRequestException, ValidationError } from '@nestjs/common';

/**
 * Flattens class-validator errors into a `{ path: [messages] }` map,
 * with dot-notation paths for nested objects/arrays
 * (e.g. `customer.identification`, `items.0.taxes.0.code`).
 */
export function flattenValidationErrors(
  errors: ValidationError[],
  parent = '',
): Record<string, string[]> {
  const acc: Record<string, string[]> = {};
  for (const err of errors) {
    const path = parent ? `${parent}.${err.property}` : err.property;
    if (err.constraints) {
      acc[path] = Object.values(err.constraints);
    }
    if (err.children?.length) {
      Object.assign(acc, flattenValidationErrors(err.children, path));
    }
  }
  return acc;
}

/**
 * Exception factory for the global ValidationPipe: instead of a generic
 * "Bad Request", it returns `{ statusCode, message, errors }` with per-field
 * detail, so the client knows exactly what to fix.
 */
export function validationExceptionFactory(
  errors: ValidationError[],
): BadRequestException {
  return new BadRequestException({
    statusCode: 400,
    message: 'Error de validación',
    errors: flattenValidationErrors(errors),
  });
}
