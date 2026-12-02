export type KiChipType = 'filter' | 'input' | 'assist';

export function chipType(value: unknown): KiChipType {
  return value === 'input' || value === 'assist' ? value : 'filter';
}

export function chipActivation(
  kind: KiChipType,
  disabled: boolean,
  selected: boolean,
): { kind: 'change'; selected: boolean } | { kind: 'activate' } | undefined {
  if (disabled) return undefined;
  return kind === 'filter' ? { kind: 'change', selected: !selected } : { kind: 'activate' };
}
