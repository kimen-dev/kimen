import { createContext } from 'react';

/** Whether a transcript row precedes the latest assistant reply. */
export const ConversationTranscript = createContext<boolean | undefined>(undefined);

export const conversationMessage = Symbol();

/** Read the renderer marker through React's memo and forwardRef wrappers. */
export function isConversationMessage(type: unknown): boolean {
  while (type && typeof type === 'object') {
    const wrapper = type as { type?: unknown; render?: unknown };
    type = wrapper.type ?? wrapper.render;
  }
  return typeof type === 'function' && Object.hasOwn(type, conversationMessage);
}
