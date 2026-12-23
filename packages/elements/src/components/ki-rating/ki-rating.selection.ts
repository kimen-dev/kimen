export function ratingLabel(
  pattern: string,
  value: number,
  max: number,
  format: (value: number) => string = String,
): string {
  return pattern.replaceAll('{value}', format(value)).replaceAll('{max}', format(max));
}

export function changedRating(
  current: number,
  next: number,
  unavailable: boolean,
): number | undefined {
  return unavailable || current === next ? undefined : next;
}

export function ratingArtwork(position: number, displayed: number): 'filled' | 'half' | 'empty' {
  return displayed >= position ? 'filled' : displayed === position - 0.5 ? 'half' : 'empty';
}
