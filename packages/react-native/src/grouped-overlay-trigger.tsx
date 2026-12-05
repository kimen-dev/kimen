import { cloneElement, isValidElement, use, useEffect } from 'react';

import { GroupedAnchorPresentation } from './grouped-anchor.js';
import { GroupedControl } from './grouped-control.js';
import { isOverlayControl } from './overlay-control.js';
import { OverlayTrigger } from './overlay-trigger.js';
import type { OverlayTriggerProps, TriggerProps } from './overlay-trigger.js';

const menuAction = { href: undefined, expanded: undefined, toggle: false };

/** Give a canonical button's rendered Pressable the overlay activation and group paint. */
export function GroupedOverlayTrigger(props: OverlayTriggerProps) {
  const group = use(GroupedAnchorPresentation);
  const inherited = use(GroupedControl);
  const { children, onActivate } = props;
  const control = isValidElement<TriggerProps>(children) && isOverlayControl(children.type);
  const managed = onActivate !== undefined;
  const destination = managed && control ? children.props.href?.trim() : undefined;
  useEffect(() => {
    if (__DEV__ && destination) {
      console.warn(
        '[Kimen] A menu anchor with a destination opens the menu. Use a button without href.',
      );
    }
  }, [destination]);

  if (!control) {
    return <OverlayTrigger {...props} />;
  }

  const presentation = group?.anchor === children ? group.presentation : inherited;
  return (
    <OverlayTrigger
      {...props}
      joined={presentation?.joined}
      decorate={(element, enhance) => (
        <GroupedControl.Provider
          value={{
            ...presentation,
            decorate: (control, state) => {
              const trigger = enhance(control, true);
              return presentation?.decorate?.(trigger, state) ?? trigger;
            },
          }}
        >
          {managed ? cloneElement(element, menuAction) : element}
        </GroupedControl.Provider>
      )}
    />
  );
}
