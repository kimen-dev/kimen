export function disclosureLineLimit(lines: number | undefined, variant: 'text' | 'code'): number {
  return lines !== undefined && Number.isFinite(lines) && lines >= 1
    ? Math.floor(lines)
    : variant === 'code'
      ? 6
      : 3;
}

export function disclosureCodeLineCount(text: string): number {
  const source = text.replace(/\r?\n$/u, '');
  return source ? source.split(/\r?\n/u).length : 0;
}
