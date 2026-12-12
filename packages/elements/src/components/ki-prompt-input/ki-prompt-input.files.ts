import { isCompositionKey } from '../../utils/keyboard-intent';
export type RejectionReason = 'type' | 'size' | 'count';

interface Attachment {
  name: string;
  type: string;
  size: number;
}

interface AttachmentSelection<AttachmentType> {
  accepted: AttachmentType[];
  rejected: { file: AttachmentType; reason: RejectionReason }[];
}

interface SubmitKeys {
  readonly key: string;
  readonly isComposing: boolean;
  readonly repeat: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly keyCode?: number;
}

export function acceptsFile(file: Attachment, accept: string): boolean {
  const name = file.name.toLowerCase();
  const type = file.type;
  return accept
    .toLowerCase()
    .split(',')
    .map((specifier) => specifier.trim())
    .some((rule) => {
      if (rule.startsWith('.')) return name.endsWith(rule);
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
      return rule !== '' && type === rule;
    });
}

function limit(value: number | undefined): number {
  const maximum = Math.floor(value ?? -1);
  return maximum >= 0 ? maximum : Infinity;
}

export function selectAttachments<AttachmentType extends Attachment>(
  files: Iterable<AttachmentType>,
  accept: string,
  existingCount: number,
  maxFiles?: number,
  maxSize?: number,
): AttachmentSelection<AttachmentType> {
  const remaining = limit(maxFiles) - existingCount;
  const sizeLimit = limit(maxSize);
  const accepted: AttachmentType[] = [];
  const rejected: AttachmentSelection<AttachmentType>['rejected'] = [];

  for (const file of files) {
    let reason: RejectionReason | undefined;
    if (!acceptsFile(file, accept)) reason = 'type';
    else if (file.size > sizeLimit) reason = 'size';
    else if (accepted.length >= remaining) reason = 'count';
    if (reason) rejected.push({ file, reason });
    else accepted.push(file);
  }
  return { accepted, rejected };
}

export function shouldSubmit(event: SubmitKeys, mode: 'enter' | 'mod-enter'): boolean {
  if (
    event.key !== 'Enter' ||
    event.shiftKey ||
    event.altKey ||
    event.repeat ||
    isCompositionKey(event)
  ) {
    return false;
  }
  const modified = event.ctrlKey || event.metaKey;
  return mode === 'mod-enter' ? modified : !modified;
}

export function canSendPrompt(
  disabled: boolean,
  status: 'idle' | 'submitted' | 'streaming' | undefined,
  text: string | undefined,
  count: number,
): boolean {
  return !disabled && (status ?? 'idle') === 'idle' && (!!text?.trim() || count > 0);
}

/** True while the bar layout replaces the field: a request is pending and the author chose the bar. */
export function isBusyBar(layout: string | undefined, status: string | undefined): boolean {
  return layout === 'bar' && (status === 'submitted' || status === 'streaming');
}

export function promptFileFeedback(
  rejected: readonly { file: { name: string }; reason: RejectionReason }[],
  messages: Record<RejectionReason, string>,
): string {
  return rejected
    .map(({ file, reason }) => messages[reason].replaceAll('{name}', () => file.name))
    .join(' ');
}
