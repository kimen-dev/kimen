export function orderSources<T extends { id: string }>(
  sources: readonly T[],
  references: readonly string[],
): T[] {
  const pending = new Map(sources.map((source) => [source.id, source]));
  const cited: T[] = [];
  for (const id of references) {
    const source = pending.get(id);
    if (source) {
      cited.push(source);
      pending.delete(id);
    }
  }
  return [...cited, ...pending.values()];
}

export function formatSourceLabel(
  template: string,
  values: Readonly<Record<string, string>>,
): string {
  return template.replace(/\{(\w+)\}/gu, (match, key: string) =>
    Object.hasOwn(values, key) ? (values[key] ?? match) : match,
  );
}
