import { cloneElement } from 'react';
import type { ReactElement } from 'react';
import { Platform } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';

import { clearableDisclosureAction } from './clearable-disclosure.js';
import { isOverlayPressDisabled } from './overlay-activation.js';
import type { TriggerProps } from './overlay-trigger.js';
import { textContent } from './text-content.js';

export function prepareOverlayDisclosure(
  element: ReactElement<TriggerProps>,
  pilot: boolean,
  expanded: boolean,
  requestOpen: (open: boolean) => void,
  closeLabel: string,
): ReactElement<TriggerProps> {
  const original = element.props;
  const loading = pilot && original.accessibilityState?.busy === true;
  const unavailable = loading || isOverlayPressDisabled(original);
  const android = Platform.OS === 'android';
  const triggerLabel =
    original.accessibilityLabel ??
    (typeof original.children === 'function' ? undefined : textContent(original.children));
  const label = expanded ? closeLabel || triggerLabel : triggerLabel;
  const action =
    android && !unavailable && label ? clearableDisclosureAction(expanded, label) : null;
  const extraActions = original.accessibilityActions?.filter(({ name }) => !isDisclosure(name));
  return cloneElement(element, {
    'aria-expanded': undefined,
    accessibilityState: {
      ...original.accessibilityState,
      expanded: android || unavailable ? undefined : expanded,
      selected: original.accessibilityState?.selected,
    },
    ...(android && {
      accessibilityActions: [...(extraActions ?? []), ...(action ? [action] : [])],
      onAccessibilityAction(event: AccessibilityActionEvent) {
        const { actionName } = event.nativeEvent;
        if (actionName === action?.name) {
          original.onAccessibilityTap?.();
          requestOpen(!expanded);
        } else if (!isDisclosure(actionName)) {
          original.onAccessibilityAction?.(event);
        }
      },
    }),
  });
}

function isDisclosure(name: string) {
  return ['expand', 'collapse', 'kimen-expand', 'kimen-collapse'].includes(name);
}
