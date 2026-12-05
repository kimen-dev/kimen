import { isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { isAccessibilitySubtreeHidden } from './accessibility-visibility.js';
import { overlayTextRuns } from './overlay-text.js';

interface NameOptions {
  readonly exclude?: (node: ReactElement<ViewProps>) => boolean;
  readonly iconName?: (node: ReactElement<ViewProps>) => string | undefined;
  readonly textOnly?: boolean;
}

/** Read native caption primitives and leave opaque labels to the native host. */
export function readAccessibleContent(children: ReactNode, options?: NameOptions): string {
  function read(content: ReactNode, inline = false): string {
    return overlayTextRuns(content)
      .map((run) => {
        if (typeof run === 'string') return run;
        const { node } = run;
        if (!isValidElement<ViewProps>(node)) return '';
        const { type, props } = node;
        if (isAccessibilitySubtreeHidden(props) || options?.exclude?.(node)) return '';

        const skipName = props.importantForAccessibility === 'no';
        if (!options?.textOnly && !skipName) {
          const name = props['aria-label'] ?? props.accessibilityLabel ?? options?.iconName?.(node);
          if (name !== undefined) return name;
        }
        if (type !== Text && type !== View && type !== ScrollView) return '';
        return read(props.children, inline || type === Text);
      })
      .filter((run) => run !== '')
      .join(inline ? '' : ' ');
  }

  return read(children).trim();
}
