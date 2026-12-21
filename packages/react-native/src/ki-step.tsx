import '#kimen-glyph/check';
import '#kimen-glyph/circle-alert';

import { completedStepHref } from '#kimen-shared/stepper-state';
import { Children, cloneElement, isValidElement, use, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';

import { readAccessibilityProp, nativeRole } from './accessibility-props.js';
import type { NativeAccessibilityProps } from './accessibility-props.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { resolveKiStepProps } from './generated/ki-step.js';
import type { KiStepProps } from './generated/ki-step.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { OverlayContent } from './overlay-content.js';
import { NavigationName } from './navigation-accessibility.js';
import { navigateNative } from './navigation.js';
import { useLocalizer } from './locale-text.js';
import { StepContext, defaultStepLabels } from './step-context.js';
import { textContent } from './text-content.js';
import { useFocusOutline } from './content-focus.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiStepProps } from './generated/ki-step.js';

interface LinkProps extends NativeAccessibilityProps {
  href?: string;
}

function authoredLink(children: ReactNode): ReactElement<LinkProps> | null {
  const elements = Children.toArray(children);
  const child = elements[0];
  return elements.length === 1 &&
    isValidElement<LinkProps>(child) &&
    (readAccessibilityProp(child.props, nativeRole) === 'link' || !!child.props.href)
    ? child
    : null;
}

export function KiStep(props: KiStepProps): ReactElement {
  const { children, description, href, state, testID } = resolveKiStepProps(props);
  const localized = useLocalizer('ki-stepper');
  const row = use(StepContext);
  const focus = useFocusOutline();
  const [pressed, setPressed] = useState(false);
  const { route } = useThemeContext();
  const { tokens, direction, boldText, reducedMotion } = useComponentTheme(
    'ki-step',
    'ki-stepper',
    'ki-icon',
  );
  const status = row?.state ?? state;
  const isCurrent = status === 'current';
  const label = row?.label ?? localized(`${status}Label`, defaultStepLabels[status]);
  const accessibleName = [textContent(children), label].filter(Boolean).join(', ');
  const authored = authoredLink(children);
  const destination = completedStepHref(status, href, authored !== null);
  const glyph = status === 'done' ? 'check' : status === 'error' ? 'circle-alert' : undefined;
  const { fontScale } = useWindowDimensions();
  const index = row?.index ?? 1;
  const numberWidth = tokens['ki-typography-size-caption-2'] * String(index).length;
  const extent = Math.max(
    tokens['ki-stepper-dot-size'],
    Math.max(tokens['ki-typography-line-height-caption-2'], numberWidth) * fontScale +
      2 * tokens['ki-stepper-stroke'],
  );
  const ink = tokens[`ki-stepper-${status}-fg`];
  const target = Math.max(tokens['ki-layout-touch-target'], tokens['ki-density-target-min']);
  const horizontal = row?.horizontal === true;
  const gap = tokens['ki-layout-spacing-sm'];
  const passive = !authored && !destination;
  const title = (
    <OverlayContent
      style={{
        color: destination
          ? tokens['ki-text-primary-high-em']
          : status === 'upcoming'
            ? ink
            : tokens['ki-stepper-label-fg'],
        backgroundColor: tokens['ki-stepper-label-bg'],
        fontFamily: tokens['ki-typography-family-body'],
        fontSize: tokens['ki-typography-size-body-1'],
        lineHeight: tokens['ki-typography-line-height-body-1'],
        fontWeight:
          isCurrent || boldText
            ? tokens['ki-typography-weight-body-semibold']
            : tokens['ki-typography-weight-body-normal'],
        textDecorationLine: destination ? 'underline' : 'none',
      }}
    >
      {children}
    </OverlayContent>
  );
  const titleHeight = horizontal || destination || authored ? Math.max(extent, target) : extent;
  const markerOffset = (titleHeight - extent) / 2;

  function activate() {
    if (destination) navigateNative(destination, route);
  }

  return (
    <View
      testID={testID}
      style={{
        direction,
        flexGrow: horizontal && !row.ends ? 1 : undefined,
        flexShrink: horizontal ? 1 : undefined,
        flexDirection: 'row',
        gap,
      }}
    >
      {passive && (
        <NavigationName
          role="listitem"
          label={accessibleName}
          hint={description}
          state={{ selected: isCurrent }}
        />
      )}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          alignItems: 'center',
          gap: tokens['ki-layout-spacing-xs'],
          paddingBlockStart: markerOffset,
        }}
      >
        <View
          style={{
            height: extent,
            width: extent,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tokens[`ki-stepper-${status}-bg`],
            borderColor:
              status === 'done'
                ? tokens['ki-stepper-done-bg']
                : tokens[`ki-stepper-${status}-border`],
            borderWidth: tokens['ki-stepper-stroke'],
            borderRadius: tokens['ki-corner-activity-mark'],
          }}
        >
          {glyph ? (
            <GlyphPresentationContext.Provider
              value={{ color: ink, size: tokens['ki-stepper-glyph-size'] }}
            >
              <KiIcon name={glyph} />
            </GlyphPresentationContext.Provider>
          ) : (
            <Text
              style={{
                color: ink,
                fontFamily: tokens['ki-typography-family-body'],
                fontSize: tokens['ki-typography-size-caption-2'],
                lineHeight: tokens['ki-typography-line-height-caption-2'],
                fontWeight: tokens['ki-typography-weight-body-semibold'],
                includeFontPadding: false,
              }}
            >
              {index}
            </Text>
          )}
        </View>
        {row && !row.ends && !horizontal && (
          <View
            style={{
              flexGrow: 1,
              minHeight: tokens['ki-layout-spacing-xs'],
              width: tokens['ki-stepper-stroke'],
              backgroundColor:
                status === 'done'
                  ? tokens['ki-stepper-connector-done']
                  : tokens['ki-stepper-connector'],
            }}
          />
        )}
      </View>
      <View
        accessibilityElementsHidden={passive || undefined}
        importantForAccessibility={passive ? 'no-hide-descendants' : undefined}
        style={{
          flexGrow: horizontal ? 0 : 1,
          flexShrink: 1,
          alignSelf: horizontal ? 'flex-start' : undefined,
          gap: tokens['ki-layout-spacing-xxs'],
          paddingBlockEnd: horizontal ? undefined : tokens['ki-layout-spacing-sm'],
        }}
      >
        <View style={{ minHeight: titleHeight, justifyContent: 'center' }}>
          {destination ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={accessibleName}
              accessibilityHint={description}
              focusable
              {...focus.events}
              onAccessibilityTap={activate}
              onPress={activate}
              onPressIn={() => {
                setPressed(true);
              }}
              onPressOut={() => {
                setPressed(false);
              }}
              style={{
                minWidth: target,
                minHeight: target,
                alignSelf: 'flex-start',
                justifyContent: 'center',
                ...focus.outline,
              }}
            >
              <View
                style={{
                  minHeight: target,
                  minWidth: target,
                  justifyContent: 'center',
                  backgroundColor: pressed ? tokens['ki-state-layer-pressed'] : undefined,
                  transform:
                    pressed && !reducedMotion
                      ? [{ scale: tokens['ki-motion-scale-pressed'] }]
                      : undefined,
                }}
              >
                {title}
              </View>
            </Pressable>
          ) : authored && isCurrent ? (
            cloneElement(authored, {
              accessibilityState: {
                ...authored.props.accessibilityState,
                selected: true,
              },
              'aria-selected': true,
            })
          ) : (
            title
          )}
        </View>
        {!!description && (
          <Text
            style={{
              color: tokens['ki-step-description-fg'],
              backgroundColor: tokens['ki-step-description-bg'],
              fontFamily: tokens['ki-typography-family-body'],
              fontSize: tokens['ki-typography-size-caption-2'],
              lineHeight: tokens['ki-typography-line-height-caption-2'],
            }}
          >
            {description}
          </Text>
        )}
      </View>
      {row && !row.ends && horizontal && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            marginBlockStart: (titleHeight - tokens['ki-stepper-stroke']) / 2,
            flexGrow: 1,
            minWidth: tokens['ki-layout-spacing-xs'],
            height: tokens['ki-stepper-stroke'],
            backgroundColor:
              status === 'done'
                ? tokens['ki-stepper-connector-done']
                : tokens['ki-stepper-connector'],
          }}
        />
      )}
    </View>
  );
}

canonicalGenUiViews.set(KiStep, 'ki-step');
