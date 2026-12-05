import { Children, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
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

type AuthoredTextElement = ReactElement<{ children?: ReactNode }>;

/** The text of an authored slot. A caller may exclude branches or supply their labels. */
export function plainSlotText(
  content: ReactNode,
  readChildren?: (child: AuthoredTextElement) => ReactNode,
): string {
  return Children.toArray(content)
    .map((child) => {
      if (isValidElement<{ children?: ReactNode }>(child))
        return plainSlotText(
          readChildren ? readChildren(child) : child.props.children,
          readChildren,
        );
      return typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint'
        ? String(child)
        : '';
    })
    .join('');
}
