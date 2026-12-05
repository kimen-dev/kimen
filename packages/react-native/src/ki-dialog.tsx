import { COMPACT_VIEWPORT, usesFullscreen } from '#kimen-shared/ki-dialog-fullscreen';
import { useState } from 'react';
import { Animated, Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import type { KiDialogCloseReason, KiDialogProps } from './generated/ki-dialog.js';
import { resolveKiDialogProps } from './generated/ki-dialog.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import { useOverlayDismissal } from './overlay-dismissal.js';
import { fullUsableExtent } from './overlay-insets.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiDialogCloseDetail,
  KiDialogCloseReason,
  KiDialogProps,
} from './generated/ki-dialog.js';

// The shared media query owns the breakpoint. Native has window dimensions in dp.
const compactWidth = Number(/^\(width < ([0-9.]+)px\)$/u.exec(COMPACT_VIEWPORT)?.[1]);

export function KiDialog(props: KiDialogProps) {
  const {
    children,
    closeLabel,
    closeOnBackdrop,
    confirmLabel,
    footer,
    fullscreen,
    heading,
    initialFocus,
    onKiClose,
    onKiRequestClose,
    openerRef,
    onKiConfirm,
    open: requested,
    restoreFocus,
  } = resolveKiDialogProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-dialog');
  const { width } = useWindowDimensions();
  const full = usesFullscreen(fullscreen, width < compactWidth);
  const [reason, setReason] = useState<KiDialogCloseReason | null>(null);
  const { close, open } = useOverlayDismissal<KiDialogCloseReason>(
    requested,
    (reason, fromProp) => {
      if (
        full &&
        !fromProp &&
        (reason === 'escape' || reason === 'method') &&
        onKiRequestClose?.({ reason }) === false
      )
        return false;
      closing.current = true;
      setReason(reason);
    },
    'method',
  );
  const closing = useOverlayClosing(open);
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-dialog-motion-duration'],
    tokens['ki-dialog-motion-easing'],
  );
  const ink = tokens[full ? 'ki-dialog-fullscreen-fg' : 'ki-dialog-fg'];
  const border = tokens['ki-dialog-border'];
  const padding = full ? tokens['ki-layout-spacing-zero'] : tokens['ki-dialog-padding'];

  return (
    <OverlayModal
      present={present}
      interactive={open}
      focusReady={open}
      label={heading}
      onEscape={() => {
        close('escape');
      }}
      onScrim={
        closeOnBackdrop
          ? () => {
              close('backdrop');
            }
          : undefined
      }
      openerRef={openerRef}
      onDismissed={() => {
        if (reason !== null) onKiClose?.({ reason });
      }}
      initialFocus={initialFocus}
      restoreFocus={restoreFocus}
    >
      {(entry, panel) => (
        <OverlayClosing.Provider value={closing}>
          <View
            pointerEvents="box-none"
            style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding }}
          >
            <Animated.View
              ref={panel}
              collapsable={false}
              role="dialog"
              accessibilityLabel={heading}
              style={{
                opacity,
                direction,
                flex: full ? 1 : undefined,
                flexShrink: 1,
                alignSelf: full ? 'stretch' : undefined,
                width: full ? undefined : fullUsableExtent,
                maxWidth: full ? undefined : tokens['ki-dialog-max-width'],
                backgroundColor: tokens[full ? 'ki-dialog-fullscreen-bg' : 'ki-dialog-bg'],
                borderRadius: full ? undefined : tokens['ki-dialog-radius'],
                borderColor: border?.color,
                borderWidth: border?.width,
                boxShadow: full ? undefined : [...tokens['ki-dialog-shadow']],
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: tokens['ki-dialog-gap'],
                  paddingHorizontal: tokens['ki-dialog-heading-padding-inline'],
                  paddingTop: tokens['ki-dialog-heading-padding-block-start'],
                  paddingBottom: tokens['ki-dialog-heading-padding-block-end'],
                }}
              >
                <View
                  ref={entry}
                  accessible={Platform.OS !== 'android'}
                  focusable={false}
                  importantForAccessibility="yes"
                  accessibilityRole="header"
                  accessibilityLabel={heading}
                  style={{ flex: 1 }}
                >
                  <Text
                    style={{
                      color: ink,
                      fontFamily: tokens['ki-dialog-heading-font-family'],
                      fontSize: tokens['ki-dialog-heading-font-size'],
                      fontWeight: tokens['ki-dialog-heading-font-weight'],
                      lineHeight: tokens['ki-dialog-heading-line-height'],
                      letterSpacing: tokens['ki-dialog-heading-letter-spacing'],
                    }}
                  >
                    {heading}
                  </Text>
                </View>
                <OverlayAction
                  label={closeLabel}
                  color={ink}
                  onPress={() => {
                    close('method');
                  }}
                />
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                style={{ flexGrow: full ? 1 : 0, flexShrink: 1 }}
                contentContainerStyle={{
                  paddingHorizontal: tokens['ki-dialog-body-padding-inline'],
                  paddingTop: tokens['ki-dialog-body-padding-block-start'],
                  paddingBottom: tokens['ki-dialog-body-padding-block-end'],
                }}
              >
                <OverlayContent style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>
                  {children}
                </OverlayContent>
              </ScrollView>
              {(footer != null || confirmLabel) && (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'flex-end',
                    gap: tokens['ki-dialog-gap'],
                    borderTopColor: tokens['ki-dialog-divider-color'],
                    borderTopWidth: tokens['ki-dialog-divider-width'],
                    paddingHorizontal: tokens['ki-dialog-footer-padding-inline'],
                    paddingTop: tokens['ki-dialog-footer-padding-block-start'],
                    paddingBottom: tokens['ki-dialog-footer-padding-block-end'],
                  }}
                >
                  {footer}
                  {confirmLabel && (
                    <OverlayAction
                      label={confirmLabel}
                      color={ink}
                      onPress={() => {
                        if (!closing.current) onKiConfirm?.();
                      }}
                    />
                  )}
                </View>
              )}
            </Animated.View>
          </View>
        </OverlayClosing.Provider>
      )}
    </OverlayModal>
  );
}
