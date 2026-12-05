export interface KiPromptMentionTrigger {
  char: string;
  source?: string;
  label: string;
}

export interface KiPromptMentionToken {
  id: string;
  kind: string;
  label: string;
}

export interface KiPromptMentionSuggestion extends KiPromptMentionToken {
  group?: string;
}

export interface KiPromptSuggestDetail {
  trigger: string;
  query: string;
  source?: string;
  respond: (suggestions: readonly KiPromptMentionSuggestion[]) => void;
}

export interface MentionQuery {
  trigger: string;
  query: string;
  start: number;
  end: number;
}

export interface MentionRange extends KiPromptMentionToken {
  start: number;
  end: number;
}

export function isMentionTrigger(value: unknown): value is KiPromptMentionTrigger {
  return (
    !!value &&
    typeof value === 'object' &&
    'char' in value &&
    typeof value.char === 'string' &&
    /^\S$/u.test(value.char) &&
    'label' in value &&
    typeof value.label === 'string' &&
    (!('source' in value) || value.source === undefined || typeof value.source === 'string')
  );
}

const queryCharacter = /^[\p{L}\p{M}\p{N}_.-]$/u;
const mentionBoundary = /^[\s\p{Ps}\p{Pi}"']$/u;

function previousCharacter(text: string, offset: number): number {
  const code = text.charCodeAt(offset - 1);
  const lead = text.charCodeAt(offset - 2);
  return code >= 0xdc00 && code <= 0xdfff && lead >= 0xd800 && lead <= 0xdbff
    ? offset - 2
    : offset - 1;
}

export function findMention(
  text: string,
  caret: number,
  triggers: readonly string[],
  tokens: readonly MentionRange[],
): MentionQuery | undefined {
  if (triggers.length === 0) return undefined;
  let start = caret;
  while (start > 0) {
    const previous = previousCharacter(text, start);
    if (!queryCharacter.test(text.slice(previous, start))) break;
    start = previous;
  }
  const wordTrigger = triggers.find(
    (char) => start + char.length <= caret && text.startsWith(char, start),
  );
  const trigger =
    wordTrigger ??
    triggers.find((char) => start >= char.length && text.startsWith(char, start - char.length));
  if (!trigger) return undefined;
  if (!wordTrigger) start -= trigger.length;
  const queryStart = start + trigger.length;
  if (start > 0 && !mentionBoundary.test(text.slice(previousCharacter(text, start), start))) {
    return undefined;
  }

  let end = caret;
  let lastWordEnd = caret;
  while (end < text.length) {
    const character = String.fromCodePoint(text.codePointAt(end) ?? 0);
    if (!queryCharacter.test(character)) break;
    end += character.length;
    if (character !== '.' && character !== '-') lastWordEnd = end;
  }
  if (tokens.some((token) => token.start < lastWordEnd && token.end > start)) return undefined;
  return { trigger, query: text.slice(queryStart, caret), start, end: lastWordEnd };
}

export function expandMentionRange(
  tokens: readonly MentionRange[],
  start: number,
  end: number,
): [number, number] {
  for (const token of tokens) {
    if (token.start < end && token.end > start) {
      start = Math.min(start, token.start);
      end = Math.max(end, token.end);
    }
  }
  return [start, end];
}

export function updateMentionRanges(
  tokens: readonly MentionRange[],
  start: number,
  end: number,
  insertedLength: number,
): MentionRange[] {
  const shift = insertedLength - (end - start);
  return tokens.flatMap((token) => {
    if (token.end <= start) return [token];
    if (token.start >= end)
      return [{ ...token, start: token.start + shift, end: token.end + shift }];
    return [];
  });
}

/** Determine the replaced range after an edit the browser handled itself. */
export function changedRange(
  previous: string,
  next: string,
  editStart = Number.POSITIVE_INFINITY,
  editEnd?: number,
): { start: number; end: number; insertedLength: number } {
  let start = 0;
  while (
    start < Math.min(previous.length, next.length, editStart) &&
    previous[start] === next[start]
  )
    start++;
  const minimumEnd = Math.max(start, editEnd ?? start);
  let end = previous.length;
  let nextEnd = next.length;
  while (end > minimumEnd && nextEnd > start && previous[end - 1] === next[nextEnd - 1]) {
    end--;
    nextEnd--;
  }
  return { start, end, insertedLength: nextEnd - start };
}

export interface DraftSelection {
  text: string;
  start: number;
  end: number;
}

export function editedRange(
  previous: string,
  next: string,
  selection: DraftSelection | undefined,
): ReturnType<typeof changedRange> {
  if (selection?.text !== previous) return changedRange(previous, next);

  function replacement(start: number, end: number) {
    const insertedLength = next.length - previous.length + end - start;
    if (
      start >= 0 &&
      end <= previous.length &&
      insertedLength >= 0 &&
      previous.slice(0, start) === next.slice(0, start) &&
      previous.slice(end) === next.slice(start + insertedLength)
    )
      return { start, end, insertedLength };
    return undefined;
  }

  const { start, end } = selection;
  const removed = previous.length - next.length;
  // Deletion at a collapsed selection can run backwards or forwards. Prefer
  // Backspace when the two edits have the same visible result.
  if (start === end && removed > 0) {
    return (
      replacement(start - removed, end) ??
      replacement(start, end + removed) ??
      changedRange(previous, next)
    );
  }
  return replacement(start, end) ?? changedRange(previous, next);
}
