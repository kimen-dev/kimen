interface Composer {
  value: string;
  focus(): void;
}

export function completeSuggestionSelection(
  composer: Composer | undefined,
  mode: 'send' | 'fill',
  text: string,
  cancelled: boolean,
): void {
  if (cancelled || !composer) return;
  if (mode === 'fill') composer.value = text;
  composer.focus();
}
