import type { ReactNode } from 'react';
import { Animated, View, useWindowDimensions } from 'react-native';

import { DialogHeading } from './dialog-heading.js';
import { DialogScrollBody } from './dialog-scroll-body.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import { OverlayAction } from './overlay-content.js';
import { useOverlayDismissal, usePresentedProps } from './overlay-dismissal.js';
import { KeyedOverlayModal } from './overlay-keyed-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useComponentTheme } from './theme-context.js';
import { EdgeLayer } from './overlay-layer-insets.js';

interface ConfirmationModalProps {
  testID?: string | undefined;
  heading: string;
  identifier?: ReactNode;
  closeLabel: string;
  requested: boolean;
  onClose: () => void;
  children: (closing: OverlayClosingRef) => ReactNode;
}

/** Confirmation has one fullscreen layout and no Escape or backdrop dismissal. */
export function ConfirmationModal(props: ConfirmationModalProps) {
  const { requested, onClose } = props;
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-confirmation', 'ki-dialog');
  const { width, fontScale } = useWindowDimensions();
  const { close, open, attempt, isCurrent, shown, settled } = useOverlayDismissal(
    requested,
    () => {
      closing.current = true;
      onClose();
    },
    undefined,
  );
  const { heading, identifier, closeLabel, children } = usePresentedProps(props, open && requested);
  const closing = useOverlayClosing(open && attempt.openingId !== undefined);
  const { opacity, present, exitOpacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-dialog-motion-duration'],
    tokens['ki-dialog-motion-easing'],
    true,
  );
  const ink = tokens['ki-confirmation-fg'];
  const backgroundColor = tokens['ki-confirmation-bg'];
  const headerPadding = tokens['ki-dialog-heading-padding-inline'];
  const stacked = width < tokens['ki-dialog-max-width'] || fontScale >= 2;

  return (
    <KeyedOverlayModal
      testID={props.testID}
      present={present}
      presentationId={attempt.id}
      onShow={() => {
        attempt.openingId = attempt.id;
        shown();
        if (isCurrent()) closing.current = false;
      }}
      onSettled={settled}
      interactive={open}
      focusReady={open && requested}
      onEscape={() => undefined}
      label={heading}
      // The surface reaches every edge of the window; its content stays in the safe area.
      layer={EdgeLayer}
    >
      {(entry, panel, insets) => (
        <OverlayClosing.Provider value={closing}>
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: tokens['ki-layout-spacing-zero'],
              bottom: tokens['ki-layout-spacing-zero'],
              start: tokens['ki-layout-spacing-zero'],
              end: tokens['ki-layout-spacing-zero'],
              opacity: exitOpacity,
              backgroundColor,
            }}
          />
          <View
            pointerEvents="box-none"
            style={{
              flex: 1,
              paddingTop: insets?.top,
              paddingBottom: insets?.bottom,
              paddingStart: insets?.start,
              paddingEnd: insets?.end,
            }}
          >
            <Animated.View
              ref={panel}
              collapsable={false}
              role="dialog"
              accessibilityLabel={heading}
              style={{
                opacity: exitOpacity,
                direction,
                flex: 1,
                backgroundColor,
                borderColor: tokens['ki-dialog-border']?.color,
                borderWidth: tokens['ki-dialog-border']?.width,
                transform: reducedMotion
                  ? undefined
                  : [
                      {
                        translateY: opacity.interpolate({
                          inputRange: [0, 1],
                          outputRange: [
                            tokens['ki-motion-distance-md'],
                            tokens['ki-layout-spacing-zero'],
                          ],
                        }),
                      },
                    ],
              }}
            >
              <DialogScrollBody
                backgroundColor={backgroundColor}
                header={(onLayout) => (
                  <View
                    onLayout={onLayout}
                    style={{
                      flexDirection: stacked ? 'column-reverse' : 'row',
                      alignItems: stacked ? 'stretch' : 'center',
                      gap: tokens['ki-dialog-gap'],
                      paddingHorizontal: headerPadding,
                      paddingTop: tokens['ki-dialog-heading-padding-block-start'],
                      paddingBottom: tokens['ki-dialog-heading-padding-block-end'],
                    }}
                  >
                    <OverlayAction
                      label={closeLabel}
                      color={ink}
                      maxWidth={stacked ? undefined : (width - 2 * headerPadding) / 3}
                      onPress={() => {
                        if (!closing.current) close(undefined);
                      }}
                    />
                    <View
                      style={{
                        flex: stacked ? undefined : 1,
                        gap: tokens['ki-confirmation-heading-gap'],
                      }}
                    >
                      <DialogHeading
                        entry={entry}
                        heading={heading}
                        color={ink}
                        fontFamily={tokens['ki-confirmation-heading-font-family']}
                      />
                      {identifier}
                    </View>
                  </View>
                )}
              >
                {children(closing)}
              </DialogScrollBody>
            </Animated.View>
          </View>
        </OverlayClosing.Provider>
      )}
    </KeyedOverlayModal>
  );
}
