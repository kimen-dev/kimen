import { isValidElement, useEffect } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Platform, Text } from 'react-native';

import { overlayTextRuns } from './overlay-text.js';

export function feedbackText(children: ReactNode): string {
  return overlayTextRuns(children)
    .flatMap((node) => {
      if (typeof node === 'string') return [node];
      const child = node.node;
      return isValidElement<{ children?: ReactNode }>(child) && child.type === Text
        ? [feedbackText(child.props.children)]
        : [];
    })
    .join(' ')
    .trim();
}

export function announceFeedback(message: string, urgent: boolean): void {
  if (Platform.OS === 'ios' && !urgent) {
    AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
  } else {
    AccessibilityInfo.announceForAccessibility(message);
  }
}

export function useFeedbackAnnouncement(message: string, urgent: boolean, active: boolean): void {
  useEffect(() => {
    if (active && message) announceFeedback(message, urgent);
  }, [active, message, urgent]);
}
