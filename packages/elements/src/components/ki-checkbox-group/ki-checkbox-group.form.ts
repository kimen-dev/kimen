export { checkboxGroupConstraint } from './ki-checkbox-group.constraints';

export function checkboxGroupFormValue(
  name: string | undefined,
  values: readonly string[],
): FormData | null {
  if (!name || values.length === 0) return null;

  const data = new FormData();
  for (const value of values) data.append(name, value);
  return data;
}
