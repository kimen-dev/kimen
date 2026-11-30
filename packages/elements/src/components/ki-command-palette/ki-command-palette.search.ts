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

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '');
}

function fuzzyMatch(label: string, query: string): boolean {
  const searchable = normalize(label);
  let from = 0;
  for (const character of query) {
    const index = searchable.indexOf(character, from);
    if (index < 0) return false;
    from = index + character.length;
  }
  return true;
}

export function commandGroups(
  commands: readonly KiCommandEntry[],
  query: string,
  recent: readonly string[],
  recentLabel: string,
): Map<string, KiCommandEntry[]> {
  const groups = new Map<string, KiCommandEntry[]>();
  const normalized = normalize(query.trim());
  const byId = new Map(commands.map((command) => [command.id, command]));
  const recentEntries = normalized
    ? []
    : recent.flatMap((id) => {
        const command = byId.get(id);
        return command ? [command] : [];
      });
  const added = new Set(recentEntries.map((command) => command.id));
  if (recentEntries.length) groups.set(recentLabel, recentEntries);
  for (const command of commands) {
    if (!command.id || !command.label || added.has(command.id)) continue;
    if (normalized && !fuzzyMatch(command.label, normalized)) continue;
    const group = command.group ?? '';
    const entries = groups.get(group) ?? [];
    entries.push(command);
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
