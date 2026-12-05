import { Children, Fragment, isValidElement } from 'react';
import { Text } from 'react-native';
import type { ReactNode } from 'react';
import type { TextProps } from 'react-native';

import { isAccessibilitySubtreeHidden } from './accessibility-visibility.js';
import { conversationMarkdown, conversationMarker } from './conversation-markers.js';

export function messageSourceText(children: ReactNode, inline = false): string {
  const parts: string[] = [];
  for (const child of Children.toArray(children)) {
    let source = '';
    if (isValidElement<TextProps>(child)) {
      if (child.type === Fragment) source = messageSourceText(child.props.children, inline);
      else if (child.type === Text) {
        if (!isAccessibilitySubtreeHidden(child.props))
          source = messageSourceText(child.props.children, true);
      } else {
        const read = conversationMarker(child.type, conversationMarkdown);
        if (typeof read === 'function') source = (read as (props: object) => string)(child.props);
      }
    } else if (typeof child !== 'object') source = String(child);
    if (!inline) source = source.trim();
    if (source) parts.push(source);
  }
  return parts.join(inline ? '' : ' ');
}
