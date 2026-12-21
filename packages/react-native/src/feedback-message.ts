import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import type { HostInstance } from 'react-native';

import { committedFeedbackText, feedbackText } from './feedback-announcement.js';
import { overlayTextRuns } from './overlay-text.js';

const noClippingViews = new WeakSet();

/** Plain text is available immediately. Authored views need their committed native text. */
function needsCommittedText(children: ReactNode): boolean {
  return overlayTextRuns(children).some((run) => typeof run !== 'string');
}

export function useFeedbackMessage(
  heading: string | undefined,
  children: ReactNode,
  active: boolean,
): {
  message: string | undefined;
  bodyProps:
    | { ref: RefObject<HostInstance | null>; collapsable: false; onLayout: () => void }
    | undefined;
} {
  const ref = useRef<HostInstance>(null);
  const needsCommit = active && needsCommittedText(children);
  const [committed, setCommitted] = useState<{
    children: ReactNode;
    heading: string | undefined;
    text: string;
  }>();
  function read() {
    if (!needsCommit) {
      if (committed !== undefined) setCommitted(undefined);
      return;
    }
    if (!ref.current) return;
    const text = committedFeedbackText(ref.current, noClippingViews).replace(/\s+/gu, ' ').trim();
    setCommitted((previous) =>
      previous &&
      previous.children === children &&
      previous.heading === heading &&
      previous.text === text
        ? previous
        : { children, heading, text },
    );
  }
  useLayoutEffect(read);
  const body = needsCommit
    ? committed && committed.children === children && committed.heading === heading
      ? committed.text
      : undefined
    : feedbackText(children);
  return {
    message: body === undefined ? undefined : [heading?.trim(), body].filter(Boolean).join(' '),
    bodyProps: needsCommit ? { ref, collapsable: false, onLayout: read } : undefined,
  };
}
