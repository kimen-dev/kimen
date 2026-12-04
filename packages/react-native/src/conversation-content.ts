import { Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';

import { conversationMarkdown, hasConversationMarker } from './conversation-markers.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';
import { inlineLabel } from './inline-label.js';
import { markdownAnnouncement } from './markdown-announcement.js';

export function messageSourceText(children: ReactNode): string {
  if (Array.isArray(children)) return children.map(messageSourceText).filter(Boolean).join(' ');
  if (isValidElement<KiMarkdownProps>(children)) {
    if (children.type === Fragment) return messageSourceText(children.props.children);
    if (hasConversationMarker(children.type, conversationMarkdown))
      return markdownAnnouncement(children.props);
  }
  return inlineLabel(children).trim();
}
