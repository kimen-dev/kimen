import { cloneElement, isValidElement, useCallback, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { PressableStateCallbackType } from 'react-native';

import { readAccessibilityProp, nativeLabelledBy, nativeName } from './accessibility-props.js';
import { isOverlayControl } from './overlay-control.js';
import type { TriggerProps } from './overlay-trigger.js';
import { plainText } from './plain-text.js';

type RenderTrigger = (state: PressableStateCallbackType) => ReactNode;

function ObservedTriggerContent({
  children,
  onName,
}: {
  children: ReactNode;
  onName: (name: string | undefined) => void;
}) {
  const name = plainText(children)?.trim();
  useLayoutEffect(() => {
    onName(name);
  }, [name, onName]);
  return children;
}

/** Read the name of the trigger that actually renders, including Pressable render props. */
export function useNamedOverlayTrigger(trigger: ReactNode): {
  node: ReactNode;
  name: string | undefined;
} {
  const element = isValidElement<TriggerProps & { label?: string }>(trigger) ? trigger : null;
  const content = element?.props.children;
  const [sample, setSample] = useState<{ render: RenderTrigger; name: string | undefined }>();
  const onName = useCallback(
    (name: string | undefined) => {
      if (typeof content !== 'function') return;
      setSample((previous) =>
        previous?.render === content && previous.name === name
          ? previous
          : { render: content, name },
      );
    },
    [content],
  );

  if (!element) return { node: trigger, name: undefined };
  const control = isOverlayControl(element.type);
  const label = readAccessibilityProp(
    element.props,
    nativeName,
    control ? element.props.label : undefined,
  )?.trim();
  const explicit = label === '' ? undefined : label;
  const labelledBy = readAccessibilityProp(element.props, nativeLabelledBy);
  if (typeof content !== 'function') {
    return {
      node: element,
      name:
        explicit ??
        (labelledBy ? undefined : plainText(content, control ? 'text' : 'view')?.trim()),
    };
  }
  return {
    node: cloneElement(element, {
      children: (state: PressableStateCallbackType) => (
        <ObservedTriggerContent onName={onName}>{content(state)}</ObservedTriggerContent>
      ),
    }),
    name: explicit ?? (!labelledBy && sample?.render === content ? sample.name : undefined),
  };
}
