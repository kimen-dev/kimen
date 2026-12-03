import { getIcon } from '../../utils/icon-registry.mjs';

let warnings: Set<string> | undefined;

function warnOnce(warn: (message: string) => void, message: string): void {
  warnings ??= new Set();
  if (warnings.has(message)) return;
  warnings.add(message);
  warn(message);
}

export function resolveRatingIcon(
  iconName: string | null,
  optionSingularLabel: string | null,
  optionLabel: string | null,
  warn?: (message: string) => void,
  moduleSource = '@kimen/elements',
): string {
  // An empty name asks for no particular glyph: it is the star, silently.
  const requested = iconName ?? '';
  const name = requested === '' ? 'star' : requested;
  const registered = getIcon(name) !== undefined;
  if (warn && name !== 'star') {
    if (!registered) {
      warnOnce(
        warn,
        `[Kimen] ki-rating uses star until you import "${moduleSource}/icons/${name}".`,
      );
    }
    const namesStars = [optionSingularLabel, optionLabel].some(
      (label) => label == null || /\bstars?\b/i.test(label),
    );
    if (namesStars) {
      warnOnce(
        warn,
        `[Kimen] ki-rating needs option-singular-label and option-label to name "${name}".`,
      );
    }
  }
  return registered ? name : 'star';
}
