import { asRecord, readStructuredText } from '../../utils/structured-text';

/** One tone, language or other choice for a writing action. */
export interface KiWritingOption {
  id: string;
  label: string;
  icon?: string;
}

/** A writing action that can offer a second level of choices. */
export interface KiWritingAction extends KiWritingOption {
  options?: readonly KiWritingOption[];
}

function readOption(value: unknown): KiWritingOption | undefined {
  const item = asRecord(value);
  if (!item) return undefined;
  const { id, label, icon } = item;
  return typeof id === 'string' && id.trim() && typeof label === 'string' && label.trim()
    ? { id, label, ...(typeof icon === 'string' ? { icon } : {}) }
    : undefined;
}

export function readActions(value: unknown): KiWritingAction[] | undefined {
  const choices = readStructuredText(value);
  if (!Array.isArray(choices)) return undefined;
  return choices.flatMap((choice: unknown) => {
    const action = readOption(choice);
    if (!action) return [];
    const options = asRecord(choice)?.options;
    const validOptions = Array.isArray(options)
      ? options.map(readOption).filter((option) => option !== undefined)
      : [];
    return [{ ...action, ...(validOptions.length ? { options: validOptions } : {}) }];
  });
}

export function readVersions(value: unknown): string[] | number | undefined {
  const versions = readStructuredText(value);
  if (Array.isArray(versions))
    return versions.filter((item): item is string => typeof item === 'string');
  return typeof versions === 'number' && Number.isSafeInteger(versions) && versions > 0
    ? versions
    : undefined;
}

interface RewriteDiff {
  start: string;
  removed: string;
  added: string;
  end: string;
}

export function rewriteDiff(original: string, rewrite: string): RewriteDiff {
  const before = Array.from(original);
  const after = Array.from(rewrite);
  const shortest = Math.min(before.length, after.length);
  let start = 0;
  let end = 0;
  while (start < shortest && before[start] === after[start]) start += 1;
  while (
    end < shortest - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  ) {
    end += 1;
  }
  return {
    start: before.slice(0, start).join(''),
    removed: before.slice(start, before.length - end).join(''),
    added: after.slice(start, after.length - end).join(''),
    end: before.slice(before.length - end).join(''),
  };
}
