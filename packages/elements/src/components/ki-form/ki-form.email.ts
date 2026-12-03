// HTML's single-address email constraint uses ASCII letters and digits.
const email =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/u;

export function normalizeSchemaEmail(value: string): string {
  return value.replaceAll(/[\r\n]/gu, '').replaceAll(/^[\t\f ]+|[\t\f ]+$/gu, '');
}

export function isSchemaEmail(value: string): boolean {
  return email.test(value);
}
