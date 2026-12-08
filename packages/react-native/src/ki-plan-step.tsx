import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';

import { canonicalGenUiViews } from './genui-registry.js';
import { DisclosureAction, DisclosureBody, useDisclosure } from './ai-disclosure.js';
import { plainText } from './ai-content.js';
import { resolveKiPlanStepProps } from './generated/ki-plan-step.js';
import type { KiPlanStepProps } from './generated/ki-plan-step.js';
import { KiIcon } from './ki-icon.js';
import { useComponentTheme } from './theme-context.js';

export type { KiPlanStepProps } from './generated/ki-plan-step.js';

export function KiPlanStep(props: KiPlanStepProps): ReactElement {
  const resolved = resolveKiPlanStepProps(props);
  const { direction, tokens, typography } = useComponentTheme('ki-plan-step');
  const [open, toggle, setOpen] = useDisclosure(undefined);
  const title = resolved.text ?? plainText(resolved.children);
  const labels: Partial<Record<string, string>> = {
    pending: resolved.pendingLabel,
    todo: resolved.pendingLabel,
    running: resolved.runningLabel,
    done: resolved.doneLabel,
    failed: resolved.failedLabel,
    skipped: resolved.skippedLabel,
  };
  const status = labels[resolved.state] ?? resolved.pendingLabel;
  const statusColor =
    resolved.state === 'failed'
      ? tokens['ki-plan-step-danger-fg']
      : resolved.state === 'done'
        ? tokens['ki-plan-step-success-fg']
        : tokens['ki-plan-step-detail-fg'];
  const gap = tokens['ki-layout-spacing-xs'];
  const text = (
    <>
      <Text style={{ ...typography['body-1'], color: tokens['ki-text-high-em'], flexShrink: 1 }}>
        {title}
      </Text>
      <Text style={{ ...typography['caption-1'], color: statusColor, flexShrink: 1 }}>
        {status}
      </Text>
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
          style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', gap }}
        >
          {text}
          <KiIcon name={open ? 'chevron-up' : 'chevron-down'} size="sm" />
        </DisclosureAction>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>{text}</View>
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
