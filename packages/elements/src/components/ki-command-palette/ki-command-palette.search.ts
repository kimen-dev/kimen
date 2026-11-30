export interface KiCommandEntry {
  /** Stable identifier reported when the command runs. */
  id: string;
  /** Visible and accessible command name. */
  label: string;
  /** Optional heading for this set of commands. */
  group?: string;
  /** Name of a registered decorative icon. */
  icon?: string;
  /** Display-only keyboard shortcut. */
  shortcut?: string;
}

type MatchRange = [start: number, end: number];

export interface KiCommandMatch extends KiCommandEntry {
  matches?: MatchRange[];
}

const graphemes = new Intl.Segmenter();

function normalize(text: string): string {
  const lower = text.toLowerCase().normalize('NFC');
  return /^\p{Script=Latin}/u.test(lower)
    ? lower.normalize('NFD').replace(/\p{Mark}/gu, '')
    : lower;
}

function fuzzyMatch(label: string, query: readonly string[]): MatchRange[] | null {
  const ranges: MatchRange[] = [];
  let from = 0;
  for (const { segment, index } of graphemes.segment(label)) {
    if (normalize(segment) !== query[from]) continue;
    const end = index + segment.length;
    const previous = ranges.at(-1);
    if (previous?.[1] === index) previous[1] = end;
    else ranges.push([index, end]);
    if (++from === query.length) return ranges;
  }
  return null;
}

export function commandGroups(
  commands: readonly KiCommandEntry[],
  query: string,
  recent: readonly string[],
  recentLabel: string,
): Map<string, KiCommandMatch[]> {
  const groups = new Map<string, KiCommandMatch[]>();
  const normalized = Array.from(graphemes.segment(query.trim()), ({ segment }) =>
    normalize(segment),
  );
  const usable = commands.filter(({ id, label }) => id.trim() && label.trim());
  const byId = new Map(usable.map((command) => [command.id, command]));
  const recentEntries = normalized.length
    ? []
    : recent.flatMap((id) => {
        const command = byId.get(id);
        return command ? [command] : [];
      });
  const added = new Set(recentEntries.map((command) => command.id));
  if (recentEntries.length) groups.set(recentLabel, recentEntries);
  for (const command of usable) {
    if (added.has(command.id)) continue;
    const matches = normalized.length ? fuzzyMatch(command.label, normalized) : undefined;
    if (matches === null) continue;
    const group = command.group ?? '';
    const entries = groups.get(group) ?? [];
    entries.push(matches ? { ...command, matches } : command);
    groups.set(group, entries);
    added.add(command.id);
  }
  return groups;
}

export function matchesShortcut(
  chord: string,
  event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>,
  apple: boolean,
): boolean {
  const parts = chord
    .toLowerCase()
    .split('+')
    .map((part) => part.trim());
  const key = parts.pop();
  const modifiers = new Set(
    parts.map((part) => (part === 'mod' ? (apple ? 'meta' : 'ctrl') : part)),
  );
  if (!key || key !== event.key.toLowerCase() || parts.length !== modifiers.size) return false;
  const pressed = [
    ...(event.ctrlKey ? ['ctrl'] : []),
    ...(event.metaKey ? ['meta'] : []),
    ...(event.altKey ? ['alt'] : []),
    ...(event.shiftKey ? ['shift'] : []),
  ];
  return (
    (event.ctrlKey || event.metaKey || event.altKey) &&
    pressed.length === modifiers.size &&
    pressed.every((part) => modifiers.has(part))
  );
}
