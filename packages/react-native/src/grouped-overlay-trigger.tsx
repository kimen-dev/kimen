import { isValidElement, use } from 'react';

import { GroupedAnchorPresentation } from './grouped-anchor.js';
import { GroupedControl } from './grouped-control.js';
import { isOverlayControl } from './overlay-control.js';
import { OverlayTrigger } from './overlay-trigger.js';
import type { OverlayTriggerProps } from './overlay-trigger.js';

/** Give a canonical button's rendered Pressable the overlay activation and group paint. */
export function GroupedOverlayTrigger(props: OverlayTriggerProps) {
  const group = use(GroupedAnchorPresentation);
  const inherited = use(GroupedControl);
  const { children } = props;

  if (!isValidElement(children) || !isOverlayControl(children.type)) {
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
          {element}
        </GroupedControl.Provider>
      )}
    />
  );
}
