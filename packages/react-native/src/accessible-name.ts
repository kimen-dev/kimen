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
  readonly inline?: boolean;
}

/** Read slot labels and flag opaque content that can supply a name at the native host. */
export function readAccessibleContent(
  children: ReactNode,
  options?: NameOptions,
): { text: string; hasNativeName: boolean } {
  let hasNativeName = false;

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
          if (props['aria-labelledby'] != null || props.accessibilityLabelledBy != null)
            hasNativeName = true;
        }
        if (type !== Text && type !== View && type !== ScrollView && !skipName) {
          if (options?.textOnly) return '';
          hasNativeName = true;
        }
        return read(props.children, inline || type === Text);
      })
      .filter((run) => run !== '')
      .join(inline ? '' : ' ');
  }

  const text = read(children, options?.inline).trim();
  return { text, hasNativeName };
}
