import { cloneElement } from 'react';
import type { ReactElement } from 'react';
import { Platform } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';

import {
  readAccessibilityProp,
  nativeBusy,
  nativeName,
  nativeSelected,
} from './accessibility-props.js';
import { clearableDisclosureAction } from './clearable-disclosure.js';
import { activateOverlayDisclosure, isOverlayPressDisabled } from './overlay-activation.js';
import type { TriggerProps } from './overlay-trigger.js';
import { plainText } from './plain-text.js';
import type { DisclosureLabels } from './theme-context.js';

export function prepareOverlayDisclosure(
  element: ReactElement<TriggerProps>,
  pilot: boolean,
  expanded: boolean,
  requestOpen: (open: boolean) => void,
  closeLabel: string,
  disclosureLabels: DisclosureLabels,
): ReactElement<TriggerProps> {
  const original = element.props;
  const loading = pilot && readAccessibilityProp(original, nativeBusy) === true;
  const unavailable = loading || isOverlayPressDisabled(original);
  const android = Platform.OS === 'android';
  const triggerLabel =
    readAccessibilityProp(original, nativeName) ??
    (typeof original.children === 'function' ? undefined : plainText(original.children));
  const label = expanded && closeLabel.trim() ? closeLabel : triggerLabel;
  const action =
    android && !unavailable ? clearableDisclosureAction(expanded, label, disclosureLabels) : null;
  const extraActions = original.accessibilityActions?.filter(({ name }) => !isDisclosure(name));
  return cloneElement(element, {
    'aria-expanded': undefined,
    accessibilityState: {
      ...original.accessibilityState,
      selected: readAccessibilityProp(original, nativeSelected),
      expanded: android || unavailable ? undefined : expanded,
    },
    ...(android && {
      accessibilityActions: [...(extraActions ?? []), ...(action ? [action] : [])],
      onAccessibilityAction(event: AccessibilityActionEvent) {
        const { actionName } = event.nativeEvent;
        if (actionName === action?.name) {
          activateOverlayDisclosure(
            original,
            () => {
              requestOpen(!expanded);
            },
            event,
          );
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
