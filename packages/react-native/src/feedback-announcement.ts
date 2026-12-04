import { isValidElement, useEffect } from 'react';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Platform, Text } from 'react-native';
import type { HostInstance } from 'react-native';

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

export function committedFeedbackText(
  root: HostInstance,
  clippingViews?: WeakSet<object>,
  descriptions?: WeakMap<object, string>,
): string {
  function read(node: HostInstance['childNodes'][number]): string {
    if (node.nodeType === 3) return node.textContent;
    const description = descriptions?.get(node);
    if (description !== undefined) return description ? ` ${description} ` : '';
    // Virtual text is laid out as part of its enclosing visible paragraph.
    if (node.nodeName !== 'RN:Text') {
      const host = node as typeof node &
        Pick<HostInstance, 'getBoundingClientRect' | 'measureLayout' | 'offsetParent'>;
      const { width, height } = host.getBoundingClientRect();
      // A displayed boxless host still has an offset parent in Fabric.
      // A custom host can delegate layout to its children and have no box of
      // its own. Its paragraphs still report their own visibility in Fabric.
      if (
        !width &&
        !height &&
        !host.offsetParent &&
        (host.nodeName === 'RN:View' || host.nodeName === 'RN:Paragraph')
      )
        return '';
      if (clippingViews?.has(host)) {
        const layout = { clipped: false };
        // Fabric synchronously measures the committed layout without transforms.
        host.measureLayout(root, (_x, _y, layoutWidth, layoutHeight) => {
          layout.clipped = layoutWidth === 0 || layoutHeight === 0;
        });
        if (layout.clipped) return '';
      }
    }
    const text = Array.from(node.childNodes, read).join('');
    return text && node.nodeName === 'RN:Paragraph' ? ` ${text} ` : text;
  }
  return read(root);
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
