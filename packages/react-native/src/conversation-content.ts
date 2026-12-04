import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { isAccessibilitySubtreeHidden } from './accessibility-visibility.js';
import { conversationMarkdown, conversationReader } from './conversation-context.js';
import type { KiMarkdownProps } from './generated/ki-markdown.js';
import { overlayTextRuns } from './overlay-text.js';

const transcriptContainers = new Set<unknown>([Text, View, ScrollView, Pressable]);

export function isTranscriptContainer(type: unknown): boolean {
  return transcriptContainers.has(type);
}

export function transcriptText(children: ReactNode, inline = false): string {
  const runs = overlayTextRuns(children).map((run) => {
    if (typeof run === 'string') return run;
    if (!isValidElement<KiMarkdownProps & ViewProps>(run.node)) return '';
    if (isAccessibilitySubtreeHidden(run.node.props)) return '';
    if (isTranscriptContainer(run.node.type))
      return transcriptText(run.node.props.children, run.node.type === Text);
    return conversationReader(run.node.type, conversationMarkdown)?.(run.node.props) ?? '';
  });
  return inline
    ? runs.join('')
    : runs
        .map((run) => run.trim())
        .filter(Boolean)
        .join(' ');
}
