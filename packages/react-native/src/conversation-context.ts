import { createContext } from 'react';

/** Whether a transcript row precedes the latest assistant reply. */
export const ConversationTranscript = createContext<boolean | undefined>(undefined);

export const conversationMessage = Symbol();
