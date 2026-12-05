import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import { authoredChildren } from './authored-children.js';

type TextRun = string | { key: string; node: ReactNode };

export function overlayTextRuns(children: ReactNode): TextRun[] {
  const runs: TextRun[] = [];
  let text = '';
  for (const [index, node] of authoredChildren(children).entries()) {
    if (typeof node !== 'object') {
      text += String(node);
      continue;
    }
    if (text) runs.push(text);
    text = '';
    runs.push({ key: String(isValidElement(node) ? (node.key ?? index) : index), node });
  }
  if (text) runs.push(text);
  return runs;
}

/** The authored text used for legacy option values. */
export function plainSlotText(content: ReactNode): string {
  return authoredChildren(content)
    .map((child) => {
      if (isValidElement<{ children?: ReactNode }>(child))
        return plainSlotText(child.props.children);
      return typeof child === 'object' ? '' : String(child);
    })
    .join('');
}
