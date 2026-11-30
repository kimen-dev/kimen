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

export function findMention(
  text: string,
  caret: number,
  triggers: readonly string[],
  tokens: readonly MentionRange[],
): MentionQuery | undefined {
  const part = /[^\s]*$/u.exec(text.slice(0, caret))?.[0] ?? '';
  const trigger = triggers.find((char) => part.startsWith(char));
  if (!trigger) return undefined;
  const start = caret - part.length;
  if (tokens.some((token) => token.start < caret && token.end > start)) return undefined;
  const suffix = /^[^\s]*/u.exec(text.slice(caret))?.[0] ?? '';
  const end = caret + suffix.length;
  if (tokens.some((token) => token.start < end && token.end > caret)) return undefined;
  return { trigger, query: part.slice(trigger.length), start, end };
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
): { start: number; end: number; insertedLength: number } {
  let start = 0;
  while (
    start < Math.min(previous.length, next.length, editStart) &&
    previous[start] === next[start]
  )
    start++;
  let end = previous.length;
  let nextEnd = next.length;
  while (end > start && nextEnd > start && previous[end - 1] === next[nextEnd - 1]) {
    end--;
    nextEnd--;
  }
  return { start, end, insertedLength: nextEnd - start };
}
