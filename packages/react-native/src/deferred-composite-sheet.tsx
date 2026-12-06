import {
  cloneElement,
  isValidElement,
  lazy,
  Suspense,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';

import { clearableDisclosureAction } from './clearable-disclosure.js';
import type { CompositeSheetProps } from './composite-sheet.js';
import { CompositeAction } from './composite-action.js';
import { overlayActivation } from './overlay-activation.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import type { TriggerProps } from './overlay-trigger.js';
import { useSheetEntryFocus } from './sheet-entry-focus.js';
import { useThemeContext } from './theme-context.js';

export interface DeferredSheetProps extends CompositeSheetProps {
  loading?: readonly string[] | undefined;
}

const Panel = lazy(async () => ({
  default: (await import('./deferred-sheet-layout.js')).DeferredSheetLayout,
}));

/** Present and dismiss one native modal throughout loading and the settled view. */
export function DeferredCompositeSheet(options: DeferredSheetProps) {
  const { open, setOpen, trigger, label, closeLabel, loading, surface, ink } = options;
  const {
    value: { reducedMotion, tokens, typography },
    disclosureLabels,
  } = useThemeContext();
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
  const anchor = useRef<OverlayFocusTarget>(null);
  const [layout, setLayout] = useState(0);
  const [shown, setShown] = useState(false);
  useLayoutEffect(() => {
    if (!present) setShown(false);
  }, [present]);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  };
  const toggle = () => {
    if (open) close();
    else setOpen(true);
  };
  const name = label ?? control?.props.accessibilityLabel;
  const busy = open && content === 'pending';
  const android = Platform.OS === 'android';
  const disclosure =
    android && !busy
      ? clearableDisclosureAction(open, control?.props.accessibilityLabel, disclosureLabels)
      : undefined;
  const bodyStyle = { ...typography['body-1'], color: ink };

  return (
    <>
      {control && (
        <View
          ref={anchor}
          collapsable={false}
          onLayout={() => {
            setLayout((previous) => previous + 1);
          }}
          style={{ alignSelf: 'flex-start' }}
        >
          {cloneElement(control, {
            ref: opener,
            ...overlayActivation(control.props, toggle),
            accessibilityState: {
              ...control.props.accessibilityState,
              expanded: android ? undefined : open && !busy,
              busy,
            },
            ...(disclosure && {
              accessibilityActions: [disclosure],
              onAccessibilityAction(event: AccessibilityActionEvent) {
                if (event.nativeEvent.actionName === disclosure.name) toggle();
              },
            }),
            ...(busy && {
              children: (
                <ActivityIndicator
                  accessible={false}
                  color={ink}
                  testID="kimen-menu-anchor-loading"
                />
              ),
            }),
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
        portal={options.portal}
        scrim={options.scrim ?? true}
        onScrim={options.lightDismiss === false ? undefined : close}
        onEscape={close}
        onShow={() => {
          setShown(true);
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
                  anchorRef={anchor}
                  anchorLayout={layout}
                  shown={shown}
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
