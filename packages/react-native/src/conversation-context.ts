import { createContext } from 'react';
import type { ReactNode } from 'react';
import type { KiMarkdownProps } from './generated/ki-markdown.js';

/** Whether a transcript row precedes the latest assistant reply. */
export const ConversationTranscript = createContext<boolean | undefined>(undefined);

export const conversationMessage = Symbol();

export const conversationMarkdown = Symbol();

export function conversationReader(
  type: unknown,
  marker: typeof conversationMessage,
): ((children: ReactNode) => string | undefined) | undefined;
export function conversationReader(
  type: unknown,
  marker: typeof conversationMarkdown,
): ((props: KiMarkdownProps) => string | undefined) | undefined;
export function conversationReader(type: unknown, marker: symbol): unknown {
  // React memo and forwardRef preserve the behavior of the wrapped component.
  while (type && typeof type === 'object') {
    const wrapper = type as { type?: unknown; render?: unknown };
    type = wrapper.type ?? wrapper.render;
  }
  if (typeof type !== 'function' || !Object.hasOwn(type, marker)) return undefined;
  const reader = (type as unknown as Record<symbol, unknown>)[marker];
  return typeof reader === 'function'
    ? (reader)
    : undefined;
}
