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

// The text's line, relative to the padding box of `through`: the element the
// pointer is aimed at. Playwright refuses to aim at text that ignores the
// pointer (the ki-radio label), so such text is reached through its host, at
// the same point a person would press.
function textPosition(target: Element, through: Element) {
  const range = document.createRange();
  range.selectNodeContents(target);
  const line = range.getBoundingClientRect();
  const box = through.getBoundingClientRect();
  const left = box.left + through.clientLeft;
  const top = box.top + through.clientTop;
  return {
    start: line.left - left,
    end: line.right - left,
    y: line.top - top + line.height / 2,
  };
}

export async function doubleClickText(target: Element, through = target): Promise<void> {
  const { start, end, y } = textPosition(target, through);
  await userEvent.dblClick(through, { position: { x: start + (end - start) / 3, y } });
}

export async function expectDragSelectsText(
  host: Element,
  target: Element,
  text: string,
  through = target,
): Promise<void> {
  const { start, end, y } = textPosition(target, through);
  const finish = { x: end - 1, y };
  try {
    await userEvent.pointer([
      { target: through, coords: { x: start + 1, y }, keys: '[MouseLeft>]' },
      { target: through, coords: finish },
      { target: through, coords: finish, keys: '[/MouseLeft]' },
    ]);
    expect(selections(host).some((selection) => selection?.toString().includes(text))).toBe(true);
  } finally {
    for (const selection of selections(host)) selection?.removeAllRanges();
  }
}
