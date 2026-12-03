export function aggregateFormValidity<T, Invalid extends T>(
  fields: readonly T[],
  invalid: (field: T) => field is Invalid,
): { errors: Invalid[]; first: Invalid | undefined; valid: boolean };
export function aggregateFormValidity<T>(
  fields: readonly T[],
  invalid: (field: T) => boolean,
): { errors: T[]; first: T | undefined; valid: boolean };
export function aggregateFormValidity<T>(
  fields: readonly T[],
  invalid: (field: T) => boolean,
): { errors: T[]; first: T | undefined; valid: boolean } {
  const errors = fields.filter(invalid);
  return { errors, first: errors[0], valid: errors.length === 0 };
}
