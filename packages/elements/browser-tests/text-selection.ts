import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';

type SelectionRoot = ShadowRoot & { getSelection?(): Selection | null };

function selections(host: Element): (Selection | null | undefined)[] {
  const shadow: SelectionRoot | null = host.shadowRoot;
  return [document.getSelection(), shadow?.getSelection?.()];
}

export function expectNoTextSelection(host: Element): void {
  for (const selection of selections(host)) {
    expect(selection?.toString() ?? '').toBe('');
  }
}

function textPosition(target: Element) {
  const range = document.createRange();
  range.selectNodeContents(target);
  const line = range.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  return {
    start: line.left - box.left,
    end: line.right - box.left,
    y: line.top - box.top + line.height / 2,
  };
}

export async function doubleClickText(target: Element): Promise<void> {
  const { start, end, y } = textPosition(target);
  await userEvent.dblClick(target, { position: { x: start + (end - start) / 3, y } });
}

export async function expectDragSelectsText(
  host: Element,
  target: Element,
  text: string,
): Promise<void> {
  const { start, end, y } = textPosition(target);
  const finish = { x: end - 1, y };
  try {
    await userEvent.pointer([
      { target, coords: { x: start + 1, y }, keys: '[MouseLeft>]' },
      { target, coords: finish },
      { target, coords: finish, keys: '[/MouseLeft]' },
    ]);
    expect(selections(host).some((selection) => selection?.toString().includes(text))).toBe(true);
  } finally {
    for (const selection of selections(host)) selection?.removeAllRanges();
  }
}
