import '#kimen-glyph/list-ordered';
import { KiBadge } from './ki-badge.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { arrayData } from '#kimen-shared/array-data';
import { completedSteps, isStep, runningSteps } from '#kimen-shared/ki-plan-behavior';
import { isValidElement, useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { announceNative } from './activity.js';
import { contentItems, plainText } from './ai-content.js';
import { passiveAccessibility } from './passive-focus.js';
import { resolveKiPlanProps } from './generated/ki-plan.js';
import { useLocalizer } from './locale-text.js';
import type { KiPlanProps } from './generated/ki-plan.js';
import { KiButton } from './ki-button.js';
import { KiPlanStep } from './ki-plan-step.js';
import type { KiPlanStepProps } from './ki-plan-step.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiPlanProps, KiPlanStepData, KiPlanStepState } from './generated/ki-plan.js';

export function KiPlan(props: KiPlanProps): ReactElement {
  const resolved = resolveKiPlanProps(props);
  const text = useLocalizer('ki-plan');
  const { tokens, typography, direction } = useComponentTheme('ki-plan');
  const optionalTokens = useThemeContext().value.tokens;
  const authored = contentItems(resolved.children).filter(
    (child): child is ReactElement<KiPlanStepProps> =>
      isValidElement<KiPlanStepProps>(child) && child.type === KiPlanStep,
  );
  const supplied = resolved.steps !== undefined || resolved.stepsJson !== undefined;
  const data = supplied
    ? arrayData(resolved.steps, resolved.stepsJson)
    : authored.map((element) => {
        const step = element.props;
        return {
          text: step.text ?? plainText(step.children).trim(),
          state: step.state ?? 'pending',
        };
      });
  const shown = data.filter(isStep);
  const done = completedSteps(shown);
  const total = shown.length;
  const proposed = resolved.state === 'proposed';
  const heading = text('heading', resolved.heading);
  const count = text(total === 1 ? 'countLabelOne' : 'countLabel', resolved.countLabel)
    .replaceAll('{done}', String(done))
    .replaceAll('{total}', String(total));
  const running = runningSteps(shown, text('runningLabel', resolved.runningLabel));
  const previous = useRef(running);
  useEffect(() => {
    if (previous.current !== running && running) announceNative(running);
    previous.current = running;
  }, [running]);

  const ink = tokens['ki-plan-fg'];
  const gap = tokens['ki-layout-spacing-sm'];
  const zero = tokens['ki-layout-spacing-zero'];
  const actions = [
    {
      label: text('approveLabel', resolved.approveLabel),
      action: resolved.onKiPlanApprove,
      variant: 'primary',
    },
    {
      label: text('editLabel', resolved.editLabel),
      action: resolved.onKiPlanEdit,
      variant: 'secondary',
    },
    {
      label: text('rejectLabel', resolved.rejectLabel),
      action: resolved.onKiPlanReject,
      variant: 'quaternary',
    },
  ] as const;

  return (
    <View
      testID={resolved.testID}
      style={{
        direction,
        gap,
        padding: gap,
        backgroundColor: tokens['ki-plan-bg'],
        borderColor: tokens['ki-plan-border'],
        borderWidth: tokens['ki-control-border-width'],
        borderRadius: tokens['ki-plan-radius'],
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap, flexShrink: 1 }}>
          <DecorativeGlyph
            name="list-ordered"
            size={tokens['ki-glyph-size-md']}
            ink={ink}
            strokeWidth={tokens['ki-glyph-stroke-width']}
          />
          <Text
            accessibilityRole="header"
            style={{
              ...typography['body-1'],
              color: ink,
              flexShrink: 1,
              fontWeight: tokens['ki-typography-weight-body-semibold'],
            }}
          >
            {heading}
          </Text>
        </View>
        {proposed ? (
          <KiBadge size="sm" tone="warning">
            {text('approvalLabel', resolved.approvalLabel)}
          </KiBadge>
        ) : (
          total > 0 && (
            <Text
              style={{
                ...typography['caption-1'],
                color: ink,
              }}
            >
              {count}
            </Text>
          )
        )}
      </View>
      {!proposed && total > 0 && (
        <View
          {...passiveAccessibility()}
          accessibilityRole="progressbar"
          accessibilityLabel={text('progressLabel', resolved.progressLabel)}
          accessibilityValue={{ min: 0, max: total, now: done, text: count }}
          style={{
            flexDirection: 'row',
            backgroundColor: tokens['ki-surface-s2'],
            height:
              optionalTokens['ki-progress-linear-thickness'] ?? tokens['ki-layout-spacing-xs'],
            borderRadius:
              optionalTokens['ki-progress-linear-radius'] ?? tokens['ki-corner-activity-mark'],
            overflow: 'hidden',
          }}
        >
          {done > 0 && (
            <View
              style={{
                backgroundColor: tokens['ki-text-primary-high-em'],
                flexGrow: done,
                flexBasis: zero,
              }}
            />
          )}
          {done < total && <View style={{ flexGrow: total - done, flexBasis: zero }} />}
        </View>
      )}
      <View accessibilityRole="list" accessibilityLabel={heading} style={{ gap }}>
        {supplied
          ? shown.map((step, index) => (
              <KiPlanStep
                key={index}
                text={step.text}
                state={step.state}
                {...(step.detail === undefined ? {} : { detail: step.detail })}
              />
            ))
          : authored}
      </View>
      {proposed && total > 0 && total === data.length && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
          {actions.map(({ label, action, variant }) => (
            <KiButton
              key={variant}
              size="sm"
              variant={variant}
              onClick={() => action?.({ heading: resolved.heading })}
            >
              {label.replaceAll('{plan}', () => heading)}
            </KiButton>
          ))}
        </View>
      )}
    </View>
  );
}
