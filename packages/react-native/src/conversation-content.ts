import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';

import { conversationMarkdown, hasConversationMarker } from './conversation-markers.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';
import { inlineLabel } from './inline-label.js';
import { markdownAnnouncement } from './markdown-announcement.js';

export function messageSourceText(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) => {
      if (isValidElement<KiMarkdownProps>(child)) {
        if (child.type === Fragment) return messageSourceText(child.props.children);
        if (hasConversationMarker(child.type, conversationMarkdown))
          return markdownAnnouncement(child.props);
      }
      return inlineLabel(child).trim();
    })
    .filter(Boolean)
    .join(' ');
}
