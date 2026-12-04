import { COMPACT_VIEWPORT, usesFullscreen } from '#kimen-shared/ki-dialog-fullscreen';
import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import { DialogHeading } from './dialog-heading.js';
import type { KiDialogCloseReason, KiDialogProps } from './generated/ki-dialog.js';
import { resolveKiDialogProps } from './generated/ki-dialog.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import { useOverlayDismissal } from './overlay-dismissal.js';
import { KeyedOverlayModal } from './overlay-keyed-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { nativePresentations } from './overlay-presentation-queue.js';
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
  const [viewportHeight, setViewportHeight] = useState<number>();
  const [headerHeight, setHeaderHeight] = useState(0);
  const lastOpeningId = useRef(0);
  const pendingActions = useRef<(() => void)[] | undefined>(undefined);
  const [settling, setSettling] = useState<(() => void)[]>();
  const { close, open, attempt, restoration, isCurrent } = useOverlayDismissal<KiDialogCloseReason>(
    requested,
    (reason, fromProp, closingAttempt) => {
      const openingId = closingAttempt.openingId;
      if (
        openingId !== undefined &&
        full &&
        !fromProp &&
        (reason === 'escape' || reason === 'method') &&
        onKiRequestClose?.({ reason, openingId }) === false
      )
        return false;
      closing.current = true;
      setDismissed(() => () => {
        if (closingAttempt.openingId !== undefined)
          onKiClose?.({ reason, openingId: closingAttempt.openingId });
      });
    },
    'method',
    restoreFocus,
  );
  const closing = useOverlayClosing(open && attempt.openingId !== undefined);
  useLayoutEffect(() => {
    if (!settling) return;
    pendingActions.current = undefined;
    // The host may have changed open in onKiOpen. That close takes priority
    // over every action collected during the announcement.
    if (requested) for (const action of settling) action();
    setSettling(undefined);
  }, [requested, settling]);

  const runAction = (action: () => void) => {
    if (pendingActions.current) pendingActions.current.push(action);
    else action();
  };
  const announce = () => {
    const openingId = ++lastOpeningId.current;
    attempt.openingId = openingId;
    if (isCurrent()) closing.current = false;
    if (!onKiOpen) return;
    const actions: (() => void)[] = [];
    pendingActions.current = actions;
    try {
      onKiOpen({ openingId });
    } finally {
      if (actions.length) setSettling(actions);
      else pendingActions.current = undefined;
    }
  };
  const closeOpening = (reason: KiDialogCloseReason) => {
    runAction(() => {
      if (isCurrent() && attempt.openingId !== undefined) close(reason);
    });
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
  const largeText = full && fontScale >= 2;
  const touchTarget = tokens['ki-layout-touch-target'];
  const scrollHeader =
    largeText && viewportHeight !== undefined && viewportHeight - headerHeight < touchTarget;
  const stackActions = full && (width < tokens['ki-dialog-max-width'] || largeText);
  const maxActionWidth = full
    ? Math.max(
        touchTarget,
        largeText
          ? width - 2 * headerPadding
          : (width - 2 * headerPadding - (stackActions ? headerGap : 2 * headerGap)) /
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
        runAction(() => {
          nativePresentations.run(() => {
            if (isCurrent() && attempt.openingId !== undefined) onKiConfirm?.();
          });
        });
      }}
    />
  );

  return (
    <KeyedOverlayModal
      present={present}
      presentationId={attempt.id}
      onShow={announce}
      interactive={open}
      focusReady={open && requested && !settling}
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
      {(entry, panel) => {
        const header = (
          <View
            onLayout={
              largeText
                ? ({ nativeEvent }) => {
                    setHeaderHeight(nativeEvent.layout.height);
                  }
                : undefined
            }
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
            <DialogHeading
              entry={entry}
              heading={heading}
              description={description}
              color={ink}
              grow={!stackActions}
            />
            {stackActions && (
              <View
                style={{
                  flexDirection: largeText ? 'column' : 'row',
                  justifyContent: 'space-between',
                  flexWrap: largeText ? undefined : 'wrap',
                  gap: headerGap,
                }}
              >
                {closeAction}
                {confirmAction}
              </View>
            )}
            {!stackActions && (full ? confirmAction : closeAction)}
          </View>
        );
        return (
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
                  onLayout={
                    largeText
                      ? ({ nativeEvent }) => {
                          setViewportHeight(nativeEvent.layout.height);
                        }
                      : undefined
                  }
                  style={{ flex: full ? 1 : undefined, flexShrink: 1 }}
                >
                  {!scrollHeader && header}
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    style={{ flexGrow: full ? 1 : 0, flexShrink: 1 }}
                  >
                    {scrollHeader && header}
                    <View
                      style={{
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
                    </View>
                  </ScrollView>
                </View>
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
        );
      }}
    </KeyedOverlayModal>
  );
}
