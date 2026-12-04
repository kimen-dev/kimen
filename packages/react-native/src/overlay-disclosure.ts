import { cloneElement } from 'react';
import type { ReactElement } from 'react';
import { Platform } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';

import { disclosureActions } from './disclosure-actions.js';
import { isOverlayPressDisabled } from './overlay-activation.js';
import type { TriggerProps } from './overlay-trigger.js';

export function prepareOverlayDisclosure(
  element: ReactElement<TriggerProps>,
  pilot: boolean,
  expanded: boolean,
  requestOpen: (open: boolean) => void,
): ReactElement<TriggerProps> {
  const original = element.props;
  const loading = pilot && original.accessibilityState?.busy === true;
  const unavailable = loading || isOverlayPressDisabled(original);
  const clearExpanded = unavailable && Platform.OS === 'android';
  const disclosure = disclosureActions(expanded, unavailable, (requested) => {
    if (requested !== expanded) requestOpen(requested);
  });
  const extraActions =
    disclosure &&
    original.accessibilityActions?.filter(
      (action) => action.name !== 'expand' && action.name !== 'collapse',
    );
  return cloneElement(element, {
    // Android keeps the synthesized disclosure action on its host after the state is removed.
    ...(clearExpanded && { key: `${element.key ?? ''}:unavailable` }),
    accessibilityState: {
      ...original.accessibilityState,
      expanded: clearExpanded ? undefined : expanded,
    },
    ...disclosure,
    ...(disclosure &&
      extraActions?.length && {
        accessibilityActions: [...extraActions, ...(disclosure.accessibilityActions ?? [])],
        onAccessibilityAction(event: AccessibilityActionEvent) {
          const { actionName } = event.nativeEvent;
          if (actionName === 'expand' || actionName === 'collapse') {
            disclosure.onAccessibilityAction?.(event);
          } else {
            original.onAccessibilityAction?.(event);
          }
        },
      }),
  });
}
