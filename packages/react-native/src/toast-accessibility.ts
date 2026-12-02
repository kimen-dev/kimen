import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { announceFeedback } from './feedback-announcement.js';

const announcementFallback = 30000;

const speech: { message: string; finish: () => void }[] = [];
let subscription: { remove: () => void } | undefined;

function waitForAnnouncement(message: string, complete: () => void): () => void {
  let active = true;
  function stop() {
    if (!active) return;
    active = false;
    clearTimeout(fallback);
    const index = speech.indexOf(entry);
    if (index >= 0) speech.splice(index, 1);
    if (!speech.length) {
      subscription?.remove();
      subscription = undefined;
    }
  }

  function finish() {
    if (!active) return;
    stop();
    complete();
  }

  const entry = { message, finish };
  const fallback = setTimeout(finish, announcementFallback);
  speech.push(entry);
  subscription ??= AccessibilityInfo.addEventListener('announcementFinished', (event) => {
    // VoiceOver reports text rather than an ID. Complete the first matching
    // request so repeated copies of one message cannot all finish together.
    speech.find(({ message }) => message === event.announcement)?.finish();
  });

  void AccessibilityInfo.isScreenReaderEnabled().then(
    (enabled) => {
      if (active && !enabled) finish();
    },
    () => {
      if (active) finish();
    },
  );

  return stop;
}

export function useToastAccessibility(
  active: boolean,
  message: string,
  urgent: boolean,
  duration: number | null,
): { timeout: number | null; pending: boolean } {
  const request = useMemo(() => ({ active, duration }), [active, duration]);
  const announcement = useMemo(() => ({ active, message, urgent }), [active, message, urgent]);
  const [android, setAndroid] = useState<{ request: typeof request; timeout: number }>();
  const [spoken, setSpoken] = useState<typeof announcement>();
  const recommend = Platform.OS === 'android' && active && duration !== null;
  const waitForSpeech = Platform.OS === 'ios' && active && Boolean(message) && duration !== null;

  useEffect(() => {
    if (!recommend || request.duration === null) return;
    const initial = request.duration;
    let current = true;
    const apply = (value: number) => {
      if (current)
        setAndroid({
          request,
          timeout: Number.isFinite(value) ? Math.max(initial, value) : initial,
        });
    };
    void AccessibilityInfo.getRecommendedTimeoutMillis(initial).then(apply, () => {
      apply(initial);
    });
    return () => {
      current = false;
    };
  }, [recommend, request]);

  useEffect(() => {
    if (!announcement.active || !announcement.message) return;
    const cleanup =
      Platform.OS === 'ios'
        ? waitForAnnouncement(announcement.message, () => {
            setSpoken(announcement);
          })
        : undefined;
    announceFeedback(announcement.message, announcement.urgent);
    return cleanup;
  }, [announcement]);

  const recommendation = android?.request === request ? android.timeout : undefined;
  return {
    timeout: recommendation ?? duration,
    pending:
      (recommend && recommendation === undefined) || (waitForSpeech && spoken !== announcement),
  };
}
