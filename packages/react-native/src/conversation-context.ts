import { createContext } from 'react';
import type { ReactNode } from 'react';

/** Whether a transcript row precedes the latest assistant reply. */
export const ConversationTranscript = createContext<boolean | undefined>(undefined);

export const conversationMessage = Symbol();

type MessageReader = (children: ReactNode) => string | undefined;

/** Read the renderer marker through React's memo and forwardRef wrappers. */
export function conversationMessageReader(type: unknown): MessageReader | undefined {
  while (type && typeof type === 'object') {
    const wrapper = type as { type?: unknown; render?: unknown };
    type = wrapper.type ?? wrapper.render;
  }
  if (typeof type !== 'function' || !Object.hasOwn(type, conversationMessage)) return undefined;
  return (type as unknown as { [conversationMessage]: MessageReader })[conversationMessage];
}
