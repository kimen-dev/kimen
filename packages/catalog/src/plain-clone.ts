/** Copies a trusted JSON tree on platforms without structuredClone. */
export function clonePlain<T>(data: T): T {
  return typeof structuredClone === 'function'
    ? structuredClone(data)
    : (JSON.parse(JSON.stringify(data)) as T);
}
