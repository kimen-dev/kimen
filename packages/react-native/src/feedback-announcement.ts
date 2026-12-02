import { Children, isValidElement, useEffect } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Platform, Text } from 'react-native';

export function feedbackText(children: ReactNode): string {
  return Children.toArray(children)
    .flatMap((node) => {
      if (typeof node === 'string' || typeof node === 'number') return [String(node)];
      if (isValidElement<{ children?: ReactNode }>(node) && node.type === Text) {
        return [feedbackText(node.props.children)];
      }
      return [];
    })
    .join(' ')
    .trim();
}

export function useFeedbackAnnouncement(message: string, urgent: boolean, active: boolean): void {
  useEffect(() => {
    if (!active || !message) return;
    if (Platform.OS === 'ios' && !urgent) {
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
    } else {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [active, message, urgent]);
}
