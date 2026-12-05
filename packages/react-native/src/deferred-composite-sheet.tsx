import {
  cloneElement,
  isValidElement,
  lazy,
  Suspense,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { Ref } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import type { CompositeSheetProps } from './composite-sheet-frame.js';
import { CompositeAction } from './composite-action.js';
import { overlayActivation } from './overlay-activation.js';
import type { OverlayPressProps } from './overlay-activation.js';
import { useMeasuredFrame } from './overlay-anchor.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useSheetEntryFocus } from './sheet-entry-focus.js';
import { useThemeContext } from './theme-context.js';

export interface DeferredSheetProps extends CompositeSheetProps {
  loading?: readonly string[] | undefined;
}

interface TriggerProps extends OverlayPressProps {
  accessibilityLabel?: string;
  ref?: Ref<OverlayFocusTarget>;
}

const Panel = lazy(async () => ({
  default: (await import('./deferred-sheet-layout.js')).DeferredSheetLayout,
}));

/** Present and dismiss one native modal throughout loading and the settled view. */
export function DeferredCompositeSheet(options: DeferredSheetProps) {
  const { open, setOpen, trigger, label, closeLabel, loading, surface, ink } = options;
  const { reducedMotion, tokens, typography } = useThemeContext().value;
  const moveFocus = useSheetEntryFocus(open);
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const control = isValidElement<TriggerProps>(trigger) ? trigger : undefined;
  const opener = useRef<OverlayFocusTarget>(null);
  const closing = useOverlayClosing(open);
  const [content, setContent] = useState<'pending' | 'mounted' | 'positioned'>('pending');
  const [anchorReady, setAnchorReady] = useState(false);
  const awaitingAnchor = useRef(false);
  const settleAnchor = useCallback(() => {
    if (!awaitingAnchor.current) return;
    awaitingAnchor.current = false;
    setAnchorReady(true);
  }, []);
  const anchor = useMeasuredFrame(Boolean(control && present), settleAnchor);
  const measure = anchor.measure;
  useLayoutEffect(() => {
    measure();
  }, [measure, control]);
  useLayoutEffect(() => {
    if (!present) {
      setAnchorReady(false);
      awaitingAnchor.current = false;
    }
  }, [present]);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  };
  const name = label ?? control?.props.accessibilityLabel;
  const busy = open && content === 'pending';
  const bodyStyle = { ...typography['body-1'], color: ink };

  return (
    <>
      {control && (
        <View
          ref={anchor.ref}
          collapsable={false}
          onLayout={measure}
          style={{ alignSelf: 'flex-start' }}
        >
          {cloneElement(control, {
            ref: opener,
            ...overlayActivation(control.props, () => {
              if (open) close();
              else setOpen(true);
            }),
            accessibilityState: {
              ...control.props.accessibilityState,
              expanded: open && !busy,
              busy,
            },
          })}
        </View>
      )}
      <OverlayModal
        present={present}
        interactive={open}
        focusReady={open && content === 'positioned'}
        moveFocus={moveFocus}
        openerRef={options.openerRef ?? opener}
        label={name}
        initialFocus={options.initialFocus}
        scrim={options.scrim ?? true}
        onScrim={options.lightDismiss === false ? undefined : close}
        onEscape={close}
        onShow={() => {
          if (!control) return;
          awaitingAnchor.current = true;
          measure();
        }}
        onClosed={options.onClosed}
      >
        {(entry, panelRef) =>
          present &&
          (open || content !== 'pending') && (
            <OverlayClosing.Provider value={closing}>
              <Suspense
                fallback={
                  <View
                    ref={panelRef}
                    collapsable={false}
                    accessibilityLabel={name}
                    accessibilityState={{ busy: true }}
                    style={{
                      ...surface,
                      alignSelf: 'center',
                      marginBlockStart: tokens['ki-layout-spacing-md'],
                    }}
                  >
                    <ActivityIndicator color={ink} accessible={false} />
                    {loading?.map((line, index) => (
                      <Text key={index} style={bodyStyle}>
                        {line}
                      </Text>
                    ))}
                    <CompositeAction
                      label={closeLabel}
                      paint={{ fill: surface.backgroundColor, ink }}
                      onActivate={close}
                    >
                      {(color) => <Text style={{ ...bodyStyle, color }}>{closeLabel}</Text>}
                    </CompositeAction>
                  </View>
                }
              >
                <Panel
                  options={options}
                  anchor={anchor.frame}
                  anchorReady={anchorReady}
                  external={control !== undefined}
                  opacity={opacity}
                  name={name}
                  close={close}
                  closing={closing}
                  entry={entry}
                  panelRef={panelRef}
                  onReady={setContent}
                />
              </Suspense>
            </OverlayClosing.Provider>
          )
        }
      </OverlayModal>
    </>
  );
}
