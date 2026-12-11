/** The English names of the roles, by locale key (spec 322). */
export const authorLabels = {
  user: 'You said',
  assistant: 'Assistant said',
  event: 'System event',
} as const;

/** The English wording of the reply branch picker, by locale key (spec 322). */
export const branchLabels = {
  previous: 'Previous response',
  next: 'Next response',
  status: 'Response {index} of {count}',
} as const;

export type MessageRole = keyof typeof authorLabels;

/** The locale key of a role's built-in name: `userAuthor`, `assistantAuthor`, `eventAuthor`. */
export const authorKey = (role: MessageRole): `${MessageRole}Author` => `${role}Author`;

export function messageAuthor(
  role: MessageRole,
  author?: string,
  localize: (key: string, value: string) => string = (_key, value) => value,
): string {
  const name = author?.trim();
  return name?.length ? name : localize(authorKey(role), authorLabels[role]);
}

export function messageAction(action: string | null): 'regenerate' | 'good' | 'bad' | undefined {
  return action === 'regenerate' || action === 'good' || action === 'bad' ? action : undefined;
}

export function replyBranchAction(
  { index, count }: { index: number; count: number },
  direction: 'previous' | 'next',
): number | undefined {
  const target = direction === 'previous' ? index - 1 : index + 1;
  return target >= 1 && target <= count ? target : undefined;
}

export function replyBranchStatus(
  { index, count }: { index: number; count: number },
  template: string,
): string {
  return template.replaceAll('{index}', String(index)).replaceAll('{count}', String(count));
}
