const authorLabels = {
  user: 'You said',
  assistant: 'Assistant said',
  event: 'System event',
} as const;

export function messageAuthor(role: keyof typeof authorLabels, author?: string): string {
  const name = author?.trim();
  return name?.length ? name : authorLabels[role];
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
