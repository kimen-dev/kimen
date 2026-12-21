import '#kimen-glyph/circle-check';
import '#kimen-glyph/circle-x';
import '#kimen-glyph/minus';
import { DecorativeGlyph } from './decorative-glyph.js';
import { ActivityRing } from './activity.js';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';

import { canonicalGenUiViews } from './genui-registry.js';
import { DisclosureAction, DisclosureBody, useDisclosure } from './ai-disclosure.js';
import { plainText } from './ai-content.js';
import { resolveKiPlanStepProps } from './generated/ki-plan-step.js';
import { useLocalizer } from './locale-text.js';
import type { KiPlanStepProps } from './generated/ki-plan-step.js';
import { KiIcon } from './ki-icon.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiPlanStepProps } from './generated/ki-plan-step.js';

export function KiPlanStep(props: KiPlanStepProps): ReactElement {
  const resolved = resolveKiPlanStepProps(props);
  const localized = useLocalizer('ki-plan-step');
  const { direction, reducedMotion, tokens, typography } = useComponentTheme('ki-plan-step');
  const optionalTokens = useThemeContext().value.tokens;
  const [open, toggle, setOpen] = useDisclosure(undefined);
  const title = resolved.text ?? plainText(resolved.children);
  const pending = localized('pendingLabel', resolved.pendingLabel);
  const labels: Partial<Record<string, string>> = {
    pending,
    todo: pending,
    running: localized('runningLabel', resolved.runningLabel),
    done: localized('doneLabel', resolved.doneLabel),
    failed: localized('failedLabel', resolved.failedLabel),
    skipped: localized('skippedLabel', resolved.skippedLabel),
  };
  const status = labels[resolved.state] ?? pending;
  const statusColor =
    resolved.state === 'failed'
      ? tokens['ki-plan-step-danger-fg']
      : resolved.state === 'done'
        ? tokens['ki-plan-step-success-fg']
        : tokens['ki-plan-step-detail-fg'];
  const gap = tokens['ki-layout-spacing-xs'];
  const markName =
    resolved.state === 'done'
      ? 'circle-check'
      : resolved.state === 'failed'
        ? 'circle-x'
        : resolved.state === 'skipped'
          ? 'minus'
          : undefined;
  const markSize = optionalTokens['ki-button-md-icon-size'] ?? tokens['ki-glyph-size-md'];
  const text = (
    <>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ width: markSize, alignItems: 'center', justifyContent: 'center' }}
      >
        {resolved.state === 'running' ? (
          <ActivityRing
            size={optionalTokens['ki-spinner-size-sm'] ?? markSize}
            stroke={optionalTokens['ki-spinner-stroke'] ?? tokens['ki-glyph-stroke-width']}
            track={optionalTokens['ki-spinner-track'] ?? tokens['ki-outline-low-em']}
            indicator={optionalTokens['ki-spinner-indicator'] ?? statusColor}
            duration={
              optionalTokens['ki-spinner-ring-duration'] ?? tokens['ki-motion-duration-fast']
            }
            easing={optionalTokens['ki-spinner-ring-easing'] ?? tokens['ki-motion-easing-standard']}
            animated={!reducedMotion}
          />
        ) : markName ? (
          <DecorativeGlyph
            name={markName}
            size={markSize}
            ink={statusColor}
            strokeWidth={tokens['ki-glyph-stroke-width']}
          />
        ) : (
          <View
            style={{
              width: optionalTokens['ki-button-xs-icon-size'] ?? tokens['ki-glyph-size-sm'],
              height: optionalTokens['ki-button-xs-icon-size'] ?? tokens['ki-glyph-size-sm'],
              borderRadius: tokens['ki-corner-activity-mark'],
              borderWidth: tokens['ki-outline-hairline-width'],
              borderColor: tokens['ki-plan-step-pending-border'],
            }}
          />
        )}
      </View>
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
        <Text
          style={{
            ...typography['body-1'],
            color: tokens['ki-text-high-em'],
            flexShrink: 1,
            fontWeight:
              resolved.state === 'running'
                ? tokens['ki-typography-weight-body-semibold']
                : typography['body-1'].fontWeight,
          }}
        >
          {title}
        </Text>
        <Text style={{ ...typography['caption-1'], color: statusColor, flexShrink: 1 }}>
          {status}
        </Text>
      </View>
    </>
  );

  return (
    <View testID={resolved.testID} style={{ direction, gap }}>
      {resolved.detail ? (
        <DisclosureAction
          label={[title, status].filter(Boolean).join(' ')}
          expanded={open}
          onExpandedChange={setOpen}
          onActivate={toggle}
          style={{ flexDirection: 'row', justifyContent: 'flex-start', gap }}
        >
          {text}
          <KiIcon name={open ? 'chevron-up' : 'chevron-down'} size="sm" />
        </DisclosureAction>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
          {text}
        </View>
      )}
      {resolved.detail && (
        <DisclosureBody open={open}>
          <Text
            style={{
              ...typography['body-1'],
              color: tokens['ki-plan-step-detail-fg'],
              paddingStart: gap,
            }}
          >
            {resolved.detail}
          </Text>
        </DisclosureBody>
      )}
    </View>
  );
}

canonicalGenUiViews.set(KiPlanStep, 'ki-plan-step');
