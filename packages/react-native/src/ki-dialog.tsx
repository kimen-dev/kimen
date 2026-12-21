import { COMPACT_VIEWPORT, usesFullscreen } from '#kimen-shared/ki-dialog-fullscreen';
import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Text, View, useWindowDimensions } from 'react-native';
import type { ViewProps } from 'react-native';

import { formComposite } from './form-contrast.js';
import { DialogHeading } from './dialog-heading.js';
import { DialogScrollBody } from './dialog-scroll-body.js';
import type { KiDialogCloseReason, KiDialogProps } from './generated/ki-dialog.js';
import { resolveKiDialogProps } from './generated/ki-dialog.js';
import { useLocalizer } from './locale-text.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import { OverlayAction, OverlayContent } from './overlay-content.js';
import { useOverlayDismissal, usePresentedProps } from './overlay-dismissal.js';
import { fullUsableExtent } from './overlay-insets.js';
import { KeyedOverlayModal } from './overlay-keyed-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';
import { EdgeLayer } from './overlay-layer-insets.js';

export type {
  KiDialogCloseDetail,
  KiDialogCloseReason,
  KiDialogOpenDetail,
  KiDialogProps,
} from './generated/ki-dialog.js';

// The shared media query owns the breakpoint. Native has window dimensions in dp.
const compactWidth = Number(/^\(width < ([0-9.]+)px\)$/u.exec(COMPACT_VIEWPORT)?.[1]);

export function KiDialog(props: KiDialogProps) {
  const resolved = resolveKiDialogProps(props);
  return <DialogPresentation {...resolved} />;
}

function DialogPresentation(props: ReturnType<typeof resolveKiDialogProps>) {
  const requested = props.open;
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-dialog');
  const available = useThemeContext().value.tokens;
  const { width, fontScale } = useWindowDimensions();
  const [dismissed, setDismissed] = useState<(() => void) | undefined>();
  const lastOpeningId = useRef(0);
  const announcing = useRef(false);
  const pendingConfirm = useRef(false);
  const pendingClose = useRef<KiDialogCloseReason>(undefined);
  const [settling, setSettling] = useState(false);
  const { close, open, attempt, restoration, isCurrent, shown, settled } =
    useOverlayDismissal<KiDialogCloseReason>(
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
      props.restoreFocus,
    );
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
  } = usePresentedProps(props, open && requested);
  const text = useLocalizer('ki-dialog');
  const closeLabel = text(
    'closeLabel',
    closeLabelProp.trim() || resolveKiDialogProps({ heading }).closeLabel,
  );
  const confirmLabel = confirmLabelProp?.trim();
  const trimmedDescription = descriptionProp?.trim();
  const description = trimmedDescription === '' ? undefined : trimmedDescription;
  const full = usesFullscreen(fullscreen, width < compactWidth);
  const closing = useOverlayClosing(open && attempt.openingId !== undefined);
  useLayoutEffect(() => {
    if (!settling) return;
    announcing.current = false;
    const reason = pendingClose.current;
    pendingClose.current = undefined;
    if (reason && requested) close(reason);
    if (pendingConfirm.current && requested && isCurrent()) onKiConfirm?.();
    pendingConfirm.current = false;
    setSettling(false);
  }, [requested, settling, close, isCurrent, onKiConfirm]);

  const announce = () => {
    const openingId = ++lastOpeningId.current;
    attempt.openingId = openingId;
    if (isCurrent()) closing.current = false;

    announcing.current = Boolean(onKiOpen);
    try {
      onKiOpen?.({ openingId });
    } finally {
      shown();
      if (onKiOpen) setSettling(true);
    }
  };
  const closeOpening = (reason: KiDialogCloseReason) => {
    if (!isCurrent() || attempt.openingId === undefined) return;
    if (announcing.current) pendingClose.current ??= reason;
    else close(reason);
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
  const backgroundColor = tokens[full ? 'ki-dialog-fullscreen-bg' : 'ki-dialog-bg'];
  const border = tokens['ki-dialog-border'];
  const zero = tokens['ki-layout-spacing-zero'];
  const padding = full ? zero : tokens['ki-dialog-padding'];
  const bodyText = {
    color: ink,
    fontSize: tokens['ki-typography-size-body'],
    textAlign: full ? undefined : ('center' as const),
  };
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [tokens['ki-motion-distance-md'], zero],
  });

  const headerPadding = tokens['ki-dialog-heading-padding-inline'];
  const headerGap = tokens['ki-dialog-gap'];
  // Full screen, close, title and confirm share one bar; large text stacks them.
  const stackActions = full && fontScale >= 2;
  const maxActionWidth = full
    ? Math.max(
        tokens['ki-layout-touch-target'],
        stackActions ? width - 2 * headerPadding : (width - 2 * (headerPadding + headerGap)) / 3,
      )
    : undefined;

  // The slot reserves space in the current layout. The single native action
  // stays in a panel-level layer so changing layouts preserves focus.
  const touchTarget = tokens['ki-layout-touch-target'];
  const [closeWidth, setCloseWidth] = useState(touchTarget);
  const centeredHeaderWidth =
    Math.min(tokens['ki-dialog-max-width'], width - 2 * padding) - 2 * headerPadding;
  const closeMaxWidth = maxActionWidth ?? Math.max(touchTarget, centeredHeaderWidth / 3);
  // Balance the named native close target on the other side of a centered title,
  // while retaining a readable title column when the window is narrow.
  const leadingBalance = full
    ? undefined
    : Math.min(
        closeWidth + headerGap,
        Math.max(zero, centeredHeaderWidth - closeWidth - headerGap - touchTarget),
      );
  const [confirmSize, setConfirmSize] = useState({ width: touchTarget, height: touchTarget });
  const [confirmTop, setConfirmTop] = useState(tokens['ki-dialog-heading-padding-block-start']);
  const footerInset = tokens['ki-dialog-footer-padding-inline'];
  const confirmSpace = confirmLabel && (
    <View
      testID="kimen-dialog-confirm-space"
      onLayout={
        full
          ? (event) => {
              setConfirmTop(event.nativeEvent.layout.y);
            }
          : undefined
      }
      style={confirmSize}
    />
  );

  const closeAction = (
    <OverlayAction
      key="close"
      label={closeLabel}
      color={ink}
      maxWidth={closeMaxWidth}
      onLayout={({ nativeEvent: { layout } }) => {
        setCloseWidth(layout.width);
      }}
      onPress={() => {
        closeOpening('method');
      }}
    />
  );
  const confirmVariant = full ? 'ghost' : 'primary';
  // Previously emitted consumer groups may predate the dialog-owned projections.
  const confirmInk =
    tokens[`ki-dialog-confirm-${confirmVariant}-rest-fg`] ??
    available[`ki-button-${confirmVariant}-neutral-rest-fg`] ??
    tokens[full ? 'ki-text-primary-high-em' : 'ki-text-primary-on-primary'];
  const confirmFill =
    tokens[`ki-dialog-confirm-${confirmVariant}-rest-bg`] ??
    available[`ki-button-${confirmVariant}-neutral-rest-bg`] ??
    tokens[full ? 'ki-transparent-inverse' : 'ki-surface-primary-med-em'];
  const activeFill =
    tokens[`ki-dialog-confirm-${confirmVariant}-active-bg`] ??
    available[`ki-button-${confirmVariant}-neutral-active-bg`] ??
    tokens[full ? 'ki-surface-primary-low-em' : 'ki-surface-primary-med-em'];
  function confirm() {
    if (!isCurrent() || attempt.openingId === undefined) return;
    if (announcing.current) pendingConfirm.current = true;
    else onKiConfirm?.();
  }
  const confirmLayer = confirmLabel
    ? (scrollingHeader: Animated.Value | undefined) => (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            top: zero,
            bottom: zero,
            start: zero,
            end: zero,
            overflow: 'hidden',
          }}
        >
          <Animated.View
            onLayout={({
              nativeEvent: {
                layout: { width, height },
              },
            }) => {
              setConfirmSize((size) =>
                size.width === width && size.height === height ? size : { width, height },
              );
            }}
            style={{
              position: 'absolute',
              end: full ? headerPadding : footerInset,
              top: full ? confirmTop : undefined,
              bottom: full ? undefined : tokens['ki-dialog-footer-padding-block-end'],
              transform: scrollingHeader
                ? [{ translateY: Animated.multiply(scrollingHeader, -1) }]
                : undefined,
            }}
          >
            <OverlayAction
              label={confirmLabel}
              color={confirmInk}
              fill={{
                rest: confirmFill,
                pressed: full
                  ? activeFill
                  : formComposite(
                      tokens['ki-dialog-confirm-primary-active-overlay'] ??
                        available['ki-button-primary-active-overlay'] ??
                        tokens['ki-state-layer-pressed'],
                      activeFill,
                    ),
                pressedInk:
                  tokens[`ki-dialog-confirm-${confirmVariant}-active-fg`] ??
                  available[`ki-button-${confirmVariant}-neutral-active-fg`] ??
                  confirmInk,
                radius:
                  tokens['ki-dialog-confirm-radius'] ??
                  available['ki-button-md-radius'] ??
                  tokens['ki-corner-action-frame'],
                padding:
                  tokens['ki-dialog-confirm-padding-inline'] ??
                  available['ki-button-md-padding-inline'] ??
                  tokens['ki-layout-spacing-lg'],
              }}
              maxWidth={
                maxActionWidth ??
                Math.max(
                  touchTarget,
                  Math.min(tokens['ki-dialog-max-width'], width - 2 * padding) - 2 * footerInset,
                )
              }
              onPress={confirm}
            />
          </Animated.View>
        </View>
      )
    : undefined;
  const footerRow = (footer != null || (!full && confirmLabel)) && (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'flex-end',
        gap: tokens['ki-dialog-gap'],
        borderTopColor: tokens['ki-dialog-divider-color'],
        borderTopWidth: tokens['ki-dialog-divider-width'],
        paddingHorizontal: footerInset,
        paddingTop: tokens['ki-dialog-footer-padding-block-start'],
        paddingBottom: tokens['ki-dialog-footer-padding-block-end'],
      }}
    >
      {footer}
      {!full && confirmSpace}
    </View>
  );

  return (
    <KeyedOverlayModal
      testID={props.testID}
      // A centred dialog centres in the window; a full-screen one fills it.
      layer={EdgeLayer}
      present={present}
      presentationId={attempt.id}
      onShow={announce}
      interactive={open}
      focusReady={open && requested}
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
      onSettled={settled}
      initialFocus={initialFocus}
      restoration={restoration}
    >
      {(entry, panel, insets) => {
        const header = (onLayout: ViewProps['onLayout']) => (
          <View
            onLayout={onLayout}
            style={{
              flexDirection: stackActions ? 'column' : 'row',
              alignItems: stackActions ? 'stretch' : 'center',
              gap: headerGap,
              borderBottomColor:
                tokens[full ? 'ki-dialog-fullscreen-header-border' : 'ki-dialog-divider-color'],
              borderBottomWidth: full
                ? tokens['ki-outline-hairline-width']
                : tokens['ki-dialog-divider-width'],
              paddingHorizontal: headerPadding,
              paddingTop: tokens['ki-dialog-heading-padding-block-start'],
              paddingBottom: tokens['ki-dialog-heading-padding-block-end'],
            }}
          >
            {full && closeAction}
            <DialogHeading
              entry={entry}
              heading={heading}
              description={description}
              color={ink}
              grow={!stackActions}
              centered={!full}
              leadingBalance={leadingBalance}
            />
            {full ? confirmSpace : closeAction}
          </View>
        );
        return (
          <OverlayClosing.Provider value={closing}>
            <View
              pointerEvents="box-none"
              style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                padding,
                // The content stays clear of the top and bottom insets. A
                // centred dialog centres in the window; full screen, the
                // surface behind it reaches every edge of the window.
                paddingTop: padding + (insets?.top ?? zero),
                paddingBottom: padding + (insets?.bottom ?? zero),
                paddingStart: full ? insets?.start : undefined,
                paddingEnd: full ? insets?.end : undefined,
              }}
            >
              {full && (
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: zero,
                    bottom: zero,
                    start: zero,
                    end: zero,
                    opacity: exitOpacity,
                    backgroundColor,
                  }}
                />
              )}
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
                  width: full ? undefined : fullUsableExtent,
                  maxWidth: full ? undefined : tokens['ki-dialog-max-width'],
                  backgroundColor,
                  borderRadius: full ? undefined : tokens['ki-dialog-radius'],
                  borderColor: border?.color,
                  borderWidth: border?.width,
                  boxShadow: full ? undefined : [...tokens['ki-dialog-shadow']],
                }}
              >
                <DialogScrollBody
                  fullscreen={full}
                  backgroundColor={backgroundColor}
                  radius={
                    full
                      ? undefined
                      : Math.max(zero, tokens['ki-dialog-radius'] - (border?.width ?? zero))
                  }
                  header={header}
                  afterScroll={(offset) => (
                    <>
                      {footerRow}
                      {confirmLayer?.(offset)}
                    </>
                  )}
                >
                  {description && (
                    <Text style={{ ...bodyText, marginBottom: tokens['ki-dialog-gap'] }}>
                      {description}
                    </Text>
                  )}
                  <OverlayContent style={bodyText}>{children}</OverlayContent>
                </DialogScrollBody>
              </Animated.View>
            </View>
          </OverlayClosing.Provider>
        );
      }}
    </KeyedOverlayModal>
  );
}
