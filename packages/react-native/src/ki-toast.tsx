import '#kimen-glyph/x';

import { isToastTone, TONE_GLYPHS } from '#kimen-shared/ki-toast-glyphs';
import { effectiveDuration, liveRoleForTone } from '#kimen-shared/ki-toast-timing';
import { cloneElement, isValidElement, use, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, Ref } from 'react';
import { Animated, Platform, Text, View, useWindowDimensions } from 'react-native';
import { useNativeFocus } from './native-focus.js';
import Svg, { Path } from 'react-native-svg';

import { authoredChildren } from './authored-children.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { Control } from './control.js';
import { useFeedbackMessage } from './feedback-message.js';
import { FeedbackGlyph } from './feedback-glyph.js';
import type { KiToastDismissDetail, KiToastProps } from './generated/ki-toast.js';
import { legacyElevation } from './legacy-elevation.js';
import { useLocalizer } from './locale-text.js';
import { gradientPaint } from './gradient-paint.js';
import { resolveKiToastProps } from './generated/ki-toast.js';
import { KiButton } from './ki-button.js';
import { isOverlayPressDisabled, overlayActivation } from './overlay-activation.js';
import type { OverlayPressProps } from './overlay-activation.js';
import { OverlayContent } from './overlay-content.js';
import { fullUsableExtent } from './overlay-insets.js';
import { useOverlayEscape } from './overlay-escape.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useComponentTheme } from './theme-context.js';
import { useToastAccessibility } from './toast-accessibility.js';
import { useAppForeground, useToastCountdown } from './toast-countdown.js';
import { ToastStack } from './toast-stack.js';

export type { KiToastDismissDetail, KiToastProps } from './generated/ki-toast.js';

function ToastAction({ action, dismiss }: { action: ReactNode; dismiss: () => void }) {
  if (!isValidElement<OverlayPressProps & { onClick?: () => void }>(action)) return action;
  if (action.type === KiButton) {
    return cloneElement(action, {
      onClick: () => {
        if (isOverlayPressDisabled(action.props)) return;
        action.props.onClick?.();
        dismiss();
      },
    });
  }
  return cloneElement(action, overlayActivation(action.props, dismiss));
}

function ToastDismiss({
  label,
  dismiss,
  controlRef,
}: {
  label: string;
  dismiss: () => void;
  controlRef?: Ref<OverlayFocusTarget> | undefined;
}) {
  const { tokens } = useComponentTheme('ki-icon-button');
  return (
    <Control
      label={label}
      controlRef={controlRef}
      role="button"
      variant="quaternary"
      tone="neutral"
      size="xs"
      iconOnly
      onActivate={dismiss}
    >
      {() => (
        <FeedbackGlyph
          color={tokens['ki-toast-dismiss-fg']}
          size={tokens['ki-toast-icon-size']}
          name="x"
        />
      )}
    </Control>
  );
}

export function KiToast(props: KiToastProps) {
  const {
    action,
    children,
    dismissible,
    dismissLabel,
    dismissed: requested,
    duration,
    heading,
    onDismissFocus,
    onKiDismiss,
    queued,
    tone: requestedTone,
    testID,
  } = resolveKiToastProps(props);
  const text = useLocalizer('ki-toast');
  const { direction, increasedContrast, reducedMotion, reducedTransparency, tokens } =
    useComponentTheme('ki-toast');
  const stack = use(ToastStack);
  const [dismissed, setDismissed] = useState(requested === true);
  const [previous, setPrevious] = useState(requested);
  const [hovering, setHovering] = useState(false);
  if (previous !== requested) {
    setPrevious(requested);
    setDismissed(requested === true);
  }
  const active = !dismissed && !queued;
  const { focused, focusEvents } = useNativeFocus(active, stack?.onFocus);
  const leaving = useRef<KiToastDismissDetail['reason'] | null>(null);
  const restoreFocus = useRef(false);
  const role = liveRoleForTone(requestedTone);
  const foreground = useAppForeground();
  const actionNodes = authoredChildren(action).filter(
    (node) => typeof node !== 'string' || node.trim() !== '',
  );
  const hasAction = actionNodes.length > 0;
  const { fontScale } = useWindowDimensions();
  const tone = isToastTone(requestedTone) ? requestedTone : 'neutral';
  const timing = effectiveDuration(duration, tone, hasAction);
  const { opacity, present } = useOverlayMotion(
    active,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const { message, bodyProps } = useFeedbackMessage(heading, children, active);

  useLayoutEffect(() => {
    if ((present && !queued) || leaving.current === null) return;
    const reason = leaving.current;
    leaving.current = null;
    if (restoreFocus.current) {
      restoreFocus.current = false;
      onDismissFocus?.();
    }
    onKiDismiss?.({ reason });
  }, [present, queued, onDismissFocus, onKiDismiss]);

  const { timeout, pending } = useToastAccessibility(
    active && message !== undefined,
    message ?? '',
    role === 'alert',
    timing,
  );

  function leave(reason: KiToastDismissDetail['reason']) {
    if (!active || leaving.current) return;
    leaving.current = reason;
    if (focused || (Platform.OS === 'ios' && reason !== 'timeout')) {
      if (stack) stack.onDismissFocused();
      else restoreFocus.current = true;
    }
    stack?.onEngage(false);
    focusEvents.onBlur();
    setHovering(false);
    setDismissed(true);
  }

  useOverlayEscape(active && focused, () => {
    leave('escape');
  });

  useToastCountdown(
    timeout,
    active,
    message === undefined ||
      pending ||
      !foreground ||
      focused ||
      hovering ||
      (stack?.held ?? false),
    tone,
    () => {
      leave('timeout');
    },
  );
  if (!present || queued) return null;

  const ink = tokens['ki-toast-fg'];
  const shadow = tokens['ki-toast-shadow'];
  const elevation = legacyElevation(shadow);
  const gap = tokens['ki-toast-gap'];
  const padding = tokens['ki-toast-padding'];
  const iconSize = tokens['ki-toast-icon-size'];
  return (
    <Animated.View
      testID={testID}
      pointerEvents={active ? 'auto' : 'none'}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      onFocusCapture={focusEvents.onFocus}
      onBlurCapture={focusEvents.onBlur}
      onPointerEnter={({ nativeEvent }) => {
        if (nativeEvent.pointerType === 'touch') return;
        setHovering(true);
        stack?.onEngage(true);
      }}
      onPointerLeave={() => {
        setHovering(false);
        stack?.onEngage(false);
      }}
      onAccessibilityEscape={() => {
        leave('escape');
      }}
      style={{
        opacity,
        direction,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap,
        alignSelf: 'stretch',
        maxWidth: tokens['ki-toast-width'],
        padding,
        borderRadius: tokens['ki-toast-radius'],
        borderColor: tokens['ki-toast-border'],
        borderWidth: tokens['ki-toast-border-width'],
        backgroundColor: tokens['ki-toast-bg'],
        experimental_backgroundImage:
          increasedContrast || reducedTransparency
            ? undefined
            : gradientPaint(tokens['ki-toast-bg-image'], ink),
        elevation,
        boxShadow: elevation === undefined ? [...shadow] : undefined,
      }}
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width={iconSize} height={iconSize} viewBox="0 0 20 20" accessible={false}>
          <Path
            d={TONE_GLYPHS[tone]}
            fill={increasedContrast ? ink : tokens[`ki-toast-${tone}-icon`]}
            fillRule="evenodd"
          />
        </Svg>
      </View>
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
        <View
          accessible
          role={role}
          accessibilityLabel={message === '' ? undefined : message}
          style={{
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: hasAction
              ? tokens['ki-typography-size-body-1'] * fontScale * 10
              : fullUsableExtent,
            maxWidth: fullUsableExtent,
          }}
        >
          {heading && (
            <Text
              style={{
                color: ink,
                fontFamily: tokens['ki-toast-heading-font-family'],
                fontSize: tokens['ki-typography-size-body-2'],
                lineHeight: tokens['ki-typography-line-height-body-2'],
                fontWeight: tokens['ki-typography-weight-body-semibold'],
              }}
            >
              {heading}
            </Text>
          )}
          <View {...bodyProps}>
            <OverlayContent
              style={{
                color: tokens['ki-toast-message-fg'],
                fontWeight: tokens['ki-typography-weight-body-normal'],
                fontSize: tokens['ki-typography-size-body-1'],
                lineHeight: tokens['ki-typography-line-height-para'],
              }}
            >
              {children}
            </OverlayContent>
          </View>
        </View>
        {actionNodes.map((node, index) => (
          <ToastAction
            key={index}
            action={node}
            dismiss={() => {
              leave('action');
            }}
          />
        ))}
      </View>
      {dismissible && (
        <ToastDismiss
          label={text('dismissLabel', dismissLabel)}
          controlRef={active ? stack?.registerDismiss : undefined}
          dismiss={() => {
            leave('button');
          }}
        />
      )}
    </Animated.View>
  );
}

canonicalGenUiViews.set(KiToast, 'ki-toast');
