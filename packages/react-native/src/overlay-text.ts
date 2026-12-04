import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';

type TextRun = string | { key: string; node: ReactNode };

export function overlayTextRuns(children: ReactNode): TextRun[] {
  const runs: TextRun[] = [];
  let text = '';

  function flush() {
    if (text) runs.push(text);
    text = '';
  }

  function visit(content: ReactNode, parentKey: string) {
    Children.toArray(content).forEach((node, index) => {
      if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') {
        text += String(node);
        return;
      }

      const key = parentKey + '/' + String(isValidElement(node) ? (node.key ?? index) : index);
      if (isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment) {
        visit(node.props.children, key);
        return;
      }

      flush();
      runs.push({ key, node });
    });
  }

  visit(children, '');
  flush();
  return runs;
}

/** The label of a text-only slot, including authored Text and fragments. */
export function plainSlotText(content: ReactNode, exclude?: (props: ViewProps) => boolean): string {
  return Children.toArray(content)
    .map((child) => {
      if (isValidElement<ViewProps>(child))
        return exclude?.(child.props) ? '' : plainSlotText(child.props.children, exclude);
      return typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint'
        ? String(child)
        : '';
    })
    .join('');
}
