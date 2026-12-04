import { COMPACT_VIEWPORT, usesFullscreen } from '#kimen-shared/ki-dialog-fullscreen';
import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import type { KiDialogCloseReason, KiDialogProps } from './generated/ki-dialog.js';
import { resolveKiDialogProps } from './generated/ki-dialog.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import { useOverlayDismissal } from './overlay-dismissal.js';
import { KeyedOverlayModal } from './overlay-keyed-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiDialogCloseDetail,
  KiDialogCloseReason,
  KiDialogOpenDetail,
  KiDialogProps,
} from './generated/ki-dialog.js';

// The shared media query owns the breakpoint. Native has window dimensions in dp.
const compactWidth = Number(/^\(width < ([0-9.]+)px\)$/u.exec(COMPACT_VIEWPORT)?.[1]);

export function KiDialog(props: KiDialogProps) {
  const {
    children,
    closeLabel: closeLabelProp,
    closeOnBackdrop,
    confirmLabel: confirmLabelProp,
    description: descriptionProp,
    footer,
    fullscreen,
    heading,
    initialFocus,
    onKiClose,
    onKiOpen,
    onKiRequestClose,
    openerRef,
    onKiConfirm,
    open: requested,
    restoreFocus,
  } = resolveKiDialogProps(props);
  const closeLabel = closeLabelProp.trim() || resolveKiDialogProps({ heading }).closeLabel;
  const confirmLabel = confirmLabelProp?.trim();
  const trimmedDescription = descriptionProp?.trim();
  const description = trimmedDescription === '' ? undefined : trimmedDescription;
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-dialog');
  const { width, fontScale } = useWindowDimensions();
  const full = usesFullscreen(fullscreen, width < compactWidth);
  const [dismissed, setDismissed] = useState<(() => void) | undefined>();
  const activeOpening = useRef<number | undefined>(undefined);
  const announcedOpening = useRef(0);
  const { close, open, openingId, restoration } = useOverlayDismissal<KiDialogCloseReason>(
    requested,
    (reason, fromProp) => {
      const openingId = activeOpening.current;
      if (openingId === undefined) return false;
      if (
        full &&
        !fromProp &&
        (reason === 'escape' || reason === 'method') &&
        onKiRequestClose?.({ reason, openingId }) === false
      )
        return false;
      activeOpening.current = undefined;
      closing.current = true;
      setDismissed(() => () => onKiClose?.({ reason, openingId }));
    },
    'method',
    restoreFocus,
  );
  useLayoutEffect(() => {
    if (!open) {
      activeOpening.current = undefined;
    } else if (announcedOpening.current !== openingId) {
      announcedOpening.current = openingId;
      activeOpening.current = openingId;
      onKiOpen?.({ openingId });
    }
  }, [open, openingId, onKiOpen]);
  const closing = useOverlayClosing(open);
  const isCurrent = () => activeOpening.current === openingId && !closing.current;
  const closeOpening = (reason: KiDialogCloseReason) => {
    if (isCurrent()) close(reason);
  };
  const {
    opacity: progress,
    present,
    exitOpacity,
  } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-dialog-motion-duration'],
    tokens['ki-dialog-motion-easing'],
    true,
  );
  const ink = tokens[full ? 'ki-dialog-fullscreen-fg' : 'ki-dialog-fg'];
  const border = tokens['ki-dialog-border'];
  const padding = full ? tokens['ki-layout-spacing-zero'] : tokens['ki-dialog-padding'];
  const bodyText = { color: ink, fontSize: tokens['ki-typography-size-body'] };
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [tokens['ki-motion-distance-md'], tokens['ki-layout-spacing-zero']],
  });

  const headerPadding = tokens['ki-dialog-heading-padding-inline'];
  const headerGap = tokens['ki-dialog-gap'];
  const stackActions = full && (width < tokens['ki-dialog-max-width'] || fontScale >= 2);
  const maxActionWidth = full
    ? Math.max(
        tokens['ki-layout-touch-target'],
        (width - 2 * headerPadding - (stackActions ? headerGap : 2 * headerGap)) /
          (stackActions ? 2 : 3),
      )
    : undefined;

  const closeAction = (
    <OverlayAction
      label={closeLabel}
      color={ink}
      maxWidth={maxActionWidth}
      onPress={() => {
        closeOpening('method');
      }}
    />
  );
  const confirmAction = confirmLabel && (
    <OverlayAction
      label={confirmLabel}
      color={ink}
      maxWidth={maxActionWidth}
      onPress={() => {
        if (isCurrent()) onKiConfirm?.();
      }}
    />
  );

  return (
    <KeyedOverlayModal
      present={present}
      presentationId={openingId}
      interactive={open}
      focusReady={open}
      label={heading}
      onEscape={() => {
        closeOpening('escape');
      }}
      onScrim={
        closeOnBackdrop
          ? () => {
              closeOpening('backdrop');
            }
          : undefined
      }
      openerRef={openerRef}
      onDismissed={dismissed}
      initialFocus={initialFocus}
      restoration={restoration}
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
              accessibilityHint={description}
              style={{
                opacity: exitOpacity,
                transform: reducedMotion ? undefined : [{ translateY }],
                direction,
                flex: full ? 1 : undefined,
                flexShrink: 1,
                alignSelf: full ? 'stretch' : undefined,
                width: full
                  ? undefined
                  : Math.min(tokens['ki-dialog-max-width'], width - 2 * padding),
                backgroundColor: tokens[full ? 'ki-dialog-fullscreen-bg' : 'ki-dialog-bg'],
                borderRadius: full ? undefined : tokens['ki-dialog-radius'],
                borderColor: border?.color,
                borderWidth: border?.width,
                boxShadow: full ? undefined : [...tokens['ki-dialog-shadow']],
              }}
            >
              <View
                style={{
                  flexDirection: stackActions ? 'column' : 'row',
                  alignItems: stackActions ? 'stretch' : 'center',
                  gap: headerGap,
                  paddingHorizontal: headerPadding,
                  paddingTop: tokens['ki-dialog-heading-padding-block-start'],
                  paddingBottom: tokens['ki-dialog-heading-padding-block-end'],
                }}
              >
                {full && !stackActions && closeAction}
                <View
                  ref={entry}
                  accessible={Platform.OS !== 'android'}
                  focusable={false}
                  importantForAccessibility="yes"
                  accessibilityRole="header"
                  accessibilityLabel={heading}
                  accessibilityHint={description}
                  style={{ flex: stackActions ? undefined : 1 }}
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
                {stackActions && (
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: headerGap,
                    }}
                  >
                    {closeAction}
                    {confirmAction}
                  </View>
                )}
                {!stackActions && (full ? confirmAction : closeAction)}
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
                {description && (
                  <Text style={{ ...bodyText, marginBottom: tokens['ki-dialog-gap'] }}>
                    {description}
                  </Text>
                )}
                <OverlayContent style={bodyText}>{children}</OverlayContent>
              </ScrollView>
              {(footer != null || (!full && confirmLabel)) && (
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
                  {!full && confirmAction}
                </View>
              )}
            </Animated.View>
          </View>
        </OverlayClosing.Provider>
      )}
    </KeyedOverlayModal>
  );
}
