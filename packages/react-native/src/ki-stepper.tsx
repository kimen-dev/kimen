import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';

import { formatStepSummary, resolveStepState } from '#kimen-shared/stepper-state';
import { Children, isValidElement, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useFocusOutline } from './content-focus.js';
import { disclosureActions } from './disclosure-actions.js';
import { resolveKiStepProps } from './generated/ki-step.js';
import { resolveKiStepperProps } from './generated/ki-stepper.js';
import type { KiStepperProps } from './generated/ki-stepper.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { KiStep } from './ki-step.js';
import { useLocalizer } from './locale-text.js';
import type { KiStepProps } from './ki-step.js';
import { StepContext, stepperLabels } from './step-context.js';
import { useComponentTheme } from './theme-context.js';

export type { KiStepperProps } from './generated/ki-stepper.js';

function isStep(child: ReactNode): child is ReactElement<KiStepProps> {
  return isValidElement(child) && child.type === KiStep;
}

export function KiStepper(props: KiStepperProps): ReactElement {
  const resolved = resolveKiStepperProps(props);
  const { children, label, orientation } = resolved;
  const { direction, fontScale, reducedMotion, tokens } = useComponentTheme(
    'ki-stepper',
    'ki-step',
    'ki-icon',
  );
  const focus = useFocusOutline();
  const [width, setWidth] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [pressed, setPressed] = useState(false);
  const localized = useLocalizer('ki-stepper');
  const english = stepperLabels(resolved);
  const labels = {
    done: localized('doneLabel', english.done),
    current: localized('currentLabel', english.current),
    upcoming: localized('upcomingLabel', english.upcoming),
    error: localized('errorLabel', english.error),
    summary: localized('summaryLabel', english.summary),
    count: localized('countLabel', english.count),
  };
  let current = 0;
  const steps = Children.toArray(children)
    .filter(isStep)
    .map((child, index) => {
      const { state } = resolveKiStepProps(child.props);
      const resolved = resolveStepState(state, current > 0);
      if (resolved === 'current') current = index + 1;
      return { child, state: resolved };
    });
  const total = steps.length;
  const scale = Math.max(fontScale, 1);
  const gap = tokens['ki-layout-spacing-sm'];
  const minimumStep =
    tokens['ki-stepper-dot-size'] + gap + tokens['ki-layout-spacing-17xl'] * scale;
  const minimumRow =
    total * minimumStep +
    Math.max(0, total - 1) *
      (tokens['ki-layout-spacing-md'] + gap + tokens['ki-layout-spacing-xs']);
  const threshold = Math.max(tokens['ki-stepper-compact-breakpoint'] * scale, minimumRow);
  const horizontal = orientation !== 'vertical' && width >= threshold;
  const compact = orientation !== 'vertical' && !horizontal;
  const visible = !compact || expanded;
  const summary = formatStepSummary(current, total, labels.summary, labels.count);
  const progress = { min: 0, max: total, now: current, text: summary };
  function activate() {
    setExpanded((previous) => !previous);
  }
  const summaryStyle = {
    color: tokens['ki-stepper-summary-fg'],
    fontFamily: tokens['ki-typography-family-body'],
    fontSize: tokens['ki-typography-size-body-1'],
    lineHeight: tokens['ki-typography-line-height-body-1'],
    fontWeight: tokens['ki-typography-weight-body-semibold'],
  };
  return (
    <View
      testID={resolved.testID}
      style={{ direction, gap: tokens['ki-layout-spacing-md'] }}
      onLayout={({ nativeEvent }) => {
        setWidth(nativeEvent.layout.width);
      }}
    >
      {total > 0 &&
        (compact ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label ? `${summary}, ${label}` : summary}
            accessibilityState={{ expanded }}
            accessibilityValue={progress}
            focusable
            {...focus.events}
            {...disclosureActions(expanded, false, setExpanded)}
            onAccessibilityTap={activate}
            onPress={activate}
            onPressIn={() => {
              setPressed(true);
            }}
            onPressOut={() => {
              setPressed(false);
            }}
            style={{
              direction,
              alignSelf: 'flex-start',
              justifyContent: 'center',
              minHeight: tokens['ki-layout-touch-target'],
              minWidth: tokens['ki-layout-touch-target'],
              ...focus.outline,
            }}
          >
            <View
              style={{
                direction,
                flexDirection: 'row',
                alignItems: 'center',
                gap: tokens['ki-layout-spacing-sm'],
                minHeight: tokens['ki-layout-touch-target'],
                minWidth: tokens['ki-layout-touch-target'],
                backgroundColor:
                  tokens[pressed ? 'ki-state-layer-pressed' : 'ki-stepper-summary-bg'],
                transform:
                  pressed && !reducedMotion
                    ? [{ scale: tokens['ki-motion-scale-pressed'] }]
                    : undefined,
              }}
            >
              <Text style={[summaryStyle, { flexShrink: 1 }]}>{summary}</Text>
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <GlyphPresentationContext.Provider
                  value={{
                    color: tokens['ki-stepper-summary-fg'],
                    size: tokens['ki-stepper-glyph-size'],
                  }}
                >
                  <KiIcon name={expanded ? 'chevron-up' : 'chevron-down'} />
                </GlyphPresentationContext.Provider>
              </View>
            </View>
          </Pressable>
        ) : (
          <Text
            accessibilityRole="progressbar"
            accessibilityLabel={label}
            accessibilityValue={progress}
            style={summaryStyle}
          >
            {summary}
          </Text>
        ))}
      <View
        role="list"
        accessibilityLabel={label}
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
        style={{
          direction,
          display: visible ? 'flex' : 'none',
          flexDirection: horizontal ? 'row' : 'column',
          flexWrap: 'nowrap',
          gap: horizontal ? tokens['ki-layout-spacing-md'] : tokens['ki-layout-spacing-xl'],
        }}
      >
        {steps.map(({ child, state }, index) => (
          <StepContext.Provider
            key={child.key}
            value={{
              state,
              label: labels[state],
              index: index + 1,
              horizontal,
              ends: index === total - 1,
            }}
          >
            {child}
          </StepContext.Provider>
        ))}
      </View>
    </View>
  );
}
