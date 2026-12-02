import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { announceFeedback } from './feedback-announcement.js';

const announcementFallback = 30000;

interface SpeechRequest {
  message: string;
  urgent: boolean;
  finish: (() => void) | undefined;
}

const speech = new Map<string, SpeechRequest[]>();
let subscription: { remove: () => void } | undefined;

function enqueueSpeech(request: SpeechRequest) {
  const queue = speech.get(request.message);
  if (queue) {
    queue.push(request);
    return;
  }
  speech.set(request.message, [request]);
  subscription ??= AccessibilityInfo.addEventListener('announcementFinished', (event) => {
    const queue = speech.get(event.announcement);
    if (!queue) return;
    const finished = queue.shift();
    const next = queue[0];
    if (!next) speech.delete(event.announcement);
    if (!speech.size) {
      subscription?.remove();
      subscription = undefined;
    }
    if (event.success) finished?.finish?.();
    if (next) announceFeedback(next.message, next.urgent);
  });
  announceFeedback(request.message, request.urgent);
}

function waitForAnnouncement(message: string, urgent: boolean, complete: () => void): () => void {
  let active = true;
  function stop() {
    if (!active) return;
    active = false;
    clearTimeout(fallback);
    request.finish = undefined;
    const queue = speech.get(message);
    if (queue) {
      const index = queue.indexOf(request);
      // The first request is already with VoiceOver. Keep its place until
      // its event arrives, even if its toast is gone or used the fallback.
      if (index > 0) queue.splice(index, 1);
    }
  }

  function finish() {
    if (!active) return;
    stop();
    complete();
  }

  const request: SpeechRequest = { message, urgent, finish };
  const fallback = setTimeout(finish, announcementFallback);
  function speak(enabled: boolean) {
    if (!active) return;
    if (enabled) enqueueSpeech(request);
    else {
      announceFeedback(message, urgent);
      finish();
    }
  }
  void AccessibilityInfo.isScreenReaderEnabled().then(speak, () => {
    speak(false);
  });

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
    if (Platform.OS === 'ios') {
      return waitForAnnouncement(announcement.message, announcement.urgent, () => {
        setSpoken(announcement);
      });
    }
    announceFeedback(announcement.message, announcement.urgent);
  }, [announcement]);

  const recommendation = android?.request === request ? android.timeout : undefined;
  return {
    timeout: recommendation ?? duration,
    pending:
      (recommend && recommendation === undefined) || (waitForSpeech && spoken !== announcement),
  };
}
