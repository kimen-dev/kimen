import { createContext } from 'react';

/** Whether a transcript row precedes the latest assistant reply. */
export const ConversationTranscript = createContext<boolean | undefined>(undefined);

export const conversationMessage = Symbol();

export const conversationMarkdown = Symbol();

export function hasConversationMarker(type: unknown, marker: symbol): boolean {
  // React memo and forwardRef preserve the behavior of the wrapped component.
  while (type && typeof type === 'object') {
    const wrapper = type as { type?: unknown; render?: unknown };
    type = wrapper.type ?? wrapper.render;
  }
  return typeof type === 'function' && Object.hasOwn(type, marker);
}
