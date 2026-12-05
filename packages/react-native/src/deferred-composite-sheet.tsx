import { Suspense, lazy, useLayoutEffect, useState } from 'react';

import { useCompositeSheet } from './composite-sheet-frame.js';
import type { CompositeSheetProps } from './composite-sheet-frame.js';
import type { CompositeSheetPanelProps } from './composite-sheet-panel.js';

const Panel = lazy(async () => ({
  default: (await import('./composite-sheet-panel.js')).CompositeSheetPanel,
}));

function DeferredPanel(props: CompositeSheetPanelProps) {
  const [presented, setPresented] = useState(props.present);
  useLayoutEffect(() => {
    if (props.present) setPresented(true);
  }, [props.present]);

  // Once mounted, the panel owns pending native dismissal notifications.
  return props.present || presented ? (
    <Suspense fallback={null}>
      <Panel {...props} />
    </Suspense>
  ) : null;
}

export function DeferredCompositeSheet(props: CompositeSheetProps) {
  return useCompositeSheet(props, DeferredPanel);
}
