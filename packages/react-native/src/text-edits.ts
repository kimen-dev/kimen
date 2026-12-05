import { fieldTextLength } from '#kimen-shared/field-count';
import { changedRange } from '#kimen-shared/ki-prompt-input-mentions';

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

function splitsCodePoint(text: string, offset: number): boolean {
  return (text.codePointAt(offset - 1) ?? 0) > 0xffff;
}

/** Fit only the inserted text. Existing content outside the edit is preserved. */
export function fitTextEdit(
  previous: string,
  next: string,
  limit: number,
  selection: DraftSelection | undefined,
): string {
  if (fieldTextLength(next) <= limit) return next;
  const change = editedRange(previous, next, selection);
  if (!change.insertedLength) return next;
  const nextEnd = change.start + change.insertedLength;
  // The fallback diff compares individual UTF-16 units. Expand a boundary
  // when the common prefix or suffix would keep only half a code point.
  const start =
    change.start -
    Number(splitsCodePoint(previous, change.start) || splitsCodePoint(next, change.start));
  const extendEnd = Number(splitsCodePoint(previous, change.end) || splitsCodePoint(next, nextEnd));
  const end = change.end + extendEnd;
  const capacity = limit - (fieldTextLength(previous) - (end - start));
  if (capacity <= 0) return previous;
  const inserted = next.slice(start, nextEnd + extendEnd);
  let accepted = '';
  for (const character of inserted) {
    if (fieldTextLength(accepted) + fieldTextLength(character) > capacity) break;
    accepted += character;
  }
  return accepted ? previous.slice(0, start) + accepted + previous.slice(end) : previous;
}
