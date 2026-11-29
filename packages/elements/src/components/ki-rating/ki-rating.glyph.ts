import { getIcon } from '../../utils/icon-registry.mjs';

let warnings: Set<string> | undefined;

function warnOnce(message: string): void {
  warnings ??= new Set();
  if (warnings.has(message)) return;
  warnings.add(message);
  console.warn(message);
}

export function resolveRatingIcon(
  iconName: string | null,
  optionSingularLabel: string | null,
  optionLabel: string | null,
): string {
  // An empty name asks for no particular glyph: it is the star, silently.
  const requested = iconName ?? '';
  const name = requested === '' ? 'star' : requested;
  const registered = getIcon(name) !== undefined;
  if (process.env.NODE_ENV === 'development' && name !== 'star') {
    if (!registered) {
      warnOnce(`[Kimen] ki-rating uses star until you import "@kimen/elements/icons/${name}".`);
    }
    const namesStars = [optionSingularLabel, optionLabel].some(
      (label) => label == null || /\bstars?\b/i.test(label),
    );
    if (namesStars) {
      warnOnce(`[Kimen] ki-rating needs option-singular-label and option-label to name "${name}".`);
    }
  }
  return registered ? name : 'star';
}
