import { copySucceeded, feedbackTimeout } from '#kimen-shared/ki-copy-button-behavior';
import { useLayoutEffect, useRef, useState } from 'react';

import { announceNative } from './activity.js';
import type { KiCopyButtonProps } from './generated/ki-copy-button.js';

type CopyOptions = Pick<
  KiCopyButtonProps,
  | 'value'
  | 'writeClipboard'
  | 'onKiCopy'
  | 'onKiCopyError'
  | 'feedbackDuration'
  | 'copiedLabel'
  | 'copyErrorLabel'
>;

interface CopyFeedback {
  copy: () => Promise<void>;
  feedback: boolean | undefined;
}

export function useCopyFeedback(options: CopyOptions): CopyFeedback {
  const [feedback, setFeedback] = useState<boolean>();
  const pending = useRef(false);
  const completion = useRef(options);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useLayoutEffect(() => {
    completion.current = options;
  }, [options]);
  useLayoutEffect(
    () => () => {
      generation.current += 1;
      pending.current = false;
      clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    if (pending.current) return;
    pending.current = true;
    const attempt = ++generation.current;
    const { writeClipboard, value: source } = options;
    let value: string | undefined;
    try {
      if (source !== undefined && writeClipboard) {
        await writeClipboard(source);
        value = source;
      }
    } catch {
      // A host rejection produces the same feedback as a missing capability.
    }
    if (generation.current !== attempt) return;
    pending.current = false;
    clearTimeout(timer.current);
    const { feedbackDuration, copiedLabel, copyErrorLabel, onKiCopy, onKiCopyError } =
      completion.current;
    const duration = feedbackTimeout(feedbackDuration ?? Number.NaN);
    const detail = copySucceeded(value) ? { value } : undefined;
    setFeedback(Boolean(detail));
    const message = detail ? copiedLabel : copyErrorLabel;
    if (message) announceNative(message);
    if (duration > 0) {
      timer.current = setTimeout(() => {
        setFeedback(undefined);
      }, duration);
    }
    if (detail) onKiCopy?.(detail);
    else onKiCopyError?.();
  }

  return { copy, feedback };
}
