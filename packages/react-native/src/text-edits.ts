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
