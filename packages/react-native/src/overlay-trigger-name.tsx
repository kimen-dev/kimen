import { cloneElement, isValidElement, useLayoutEffect, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { PressableStateCallbackType } from 'react-native';

import { readAccessibilityProp, nativeLabelledBy, nativeName } from './accessibility-props.js';
import { isOverlayControl } from './overlay-control.js';
import type { TriggerProps } from './overlay-trigger.js';
import { plainText } from './plain-text.js';

type RenderTrigger = (state: PressableStateCallbackType) => ReactNode;
interface NameSample {
  render: RenderTrigger;
  name: string | undefined;
}

function ObservedTriggerContent({
  children,
  render,
  onName,
}: {
  children: ReactNode;
  render: RenderTrigger;
  onName: Dispatch<SetStateAction<NameSample | undefined>>;
}) {
  const name = plainText(children)?.trim();
  useLayoutEffect(() => {
    onName({ render, name });
  }, [name, onName, render]);
  return children;
}

/** Read the name of the trigger that actually renders, including Pressable render props. */
export function useNamedOverlayTrigger(trigger: ReactNode): {
  node: ReactNode;
  name: string | undefined;
} {
  const element = isValidElement<TriggerProps & { label?: string }>(trigger) ? trigger : null;
  const content = element?.props.children;
  const [sample, setSample] = useState<NameSample>();

  if (!element) return { node: trigger, name: undefined };
  const control = isOverlayControl(element.type);
  const label = readAccessibilityProp(
    element.props,
    nativeName,
    control ? element.props.label : undefined,
  )?.trim();
  if (label || readAccessibilityProp(element.props, nativeLabelledBy)) {
    return { node: element, name: label === '' ? undefined : label };
  }
  if (typeof content !== 'function') {
    return {
      node: element,
      name: plainText(content, control ? 'text' : 'view')?.trim(),
    };
  }
  return {
    node: cloneElement(element, {
      children: (state: PressableStateCallbackType) => (
        <ObservedTriggerContent render={content} onName={setSample}>
          {content(state)}
        </ObservedTriggerContent>
      ),
    }),
    name: sample?.render === content ? sample.name : undefined,
  };
}
