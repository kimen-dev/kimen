import { KiNote } from './ki-note.js';
import {
  canReportDecision,
  hasText,
  isDecisionAvailable,
} from '#kimen-shared/ki-confirmation-decision';
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { ConfirmationModal } from './confirmation-modal.js';
import { useFeedbackAnnouncement } from './feedback-announcement.js';
import type { KiConfirmationProps } from './generated/ki-confirmation.js';
import { resolveKiConfirmationProps } from './generated/ki-confirmation.js';
import { useLocalizer } from './locale-text.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiConfirmationProps } from './generated/ki-confirmation.js';

const ConfirmationActions = lazy(async () => ({
  default: (await import('./confirmation-actions.js')).ConfirmationActions,
}));

export function KiConfirmation(props: KiConfirmationProps) {
  const request = resolveKiConfirmationProps(props);
  const localized = useLocalizer('ki-confirmation');
  const {
    action,
    approveLabel,
    approvedLabel: approvedLabelProp,
    children,
    closeLabel,
    consequence,
    denyLabel,
    deniedLabel: deniedLabelProp,
    expiredLabel: expiredLabelProp,
    heading,
    onKiApprove,
    onKiDeny,
    remember,
    rememberLabel: rememberLabelProp,
    resolvedAt,
    resolvedBy,
    state,
    tone,
  } = request;
  const approvedLabel = localized('approvedLabel', approvedLabelProp);
  const deniedLabel = localized('deniedLabel', deniedLabelProp);
  const expiredLabel = localized('expiredLabel', expiredLabelProp);
  const rememberLabel = localized('rememberLabel', rememberLabelProp);
  const { direction, tokens } = useComponentTheme('ki-confirmation');
  const optionalTokens = useThemeContext().value.tokens;
  const [previous, setPrevious] = useState({ action, state, revision: 0 });
  const [dismissed, setDismissed] = useState(false);
  const [preference, setPreference] = useState(false);
  const [decision, setDecision] = useState<'approve' | 'deny'>();
  const claim = useRef({ revision: 0, decided: false });
  if (previous.action !== action || previous.state !== state) {
    setPrevious({ action, state, revision: previous.revision + 1 });
    setDecision(undefined);
    setDismissed(false);
    setPreference(false);
  }
  useLayoutEffect(() => {
    claim.current = { revision: previous.revision, decided: false };
  }, [previous.revision]);
  const outcome =
    state === 'approved'
      ? approvedLabel
      : state === 'denied'
        ? deniedLabel
        : state === 'expired'
          ? expiredLabel
          : undefined;
  useFeedbackAnnouncement(outcome ?? heading, false, hasText(heading));

  useLayoutEffect(() => {
    if (__DEV__ && state === 'pending' && (!hasText(approveLabel) || !hasText(denyLabel))) {
      console.warn('[Kimen] A pending ki-confirmation needs both approve-label and deny-label.');
    }
  }, [state, approveLabel, denyLabel]);

  if (!hasText(heading)) return null;
  const ink = tokens['ki-confirmation-fg'];
  const body = { color: ink, fontSize: tokens['ki-typography-size-body'] };
  const actionText = {
    ...body,
    alignSelf: 'flex-start' as const,
    fontSize: tokens['ki-typography-size-caption-2'],
    lineHeight: tokens['ki-typography-line-height-caption-2'],
    backgroundColor: optionalTokens['ki-markdown-inline-code-bg'] ?? tokens['ki-surface-s2'],
    borderRadius: tokens['ki-corner-inline'],
    paddingInline: tokens['ki-layout-spacing-xs'],
    paddingBlock: tokens['ki-spacing-action-hairline'],
    color: tokens['ki-confirmation-supporting-fg'],
    fontFamily: tokens['ki-typography-family-mono'],
  };
  if (outcome !== undefined) {
    return (
      <View
        testID={request.testID}
        style={{
          direction,
          backgroundColor: tokens['ki-confirmation-bg'],
          borderColor: tokens['ki-confirmation-border'],
          borderWidth: tokens['ki-confirmation-border-width'],
          borderRadius: tokens['ki-confirmation-radius'],
          padding: tokens['ki-confirmation-padding'],
          gap: tokens['ki-confirmation-gap'],
        }}
      >
        <Text style={body}>{outcome}</Text>
        <Text style={actionText}>{action}</Text>
        {!!resolvedBy && <Text style={body}>{resolvedBy}</Text>}
        {!!resolvedAt && <Text style={body}>{resolvedAt}</Text>}
      </View>
    );
  }

  function report(choice: 'approve' | 'deny') {
    const current = claim.current;
    if (!canReportDecision(request, current.decided, current.revision, previous.revision)) return;
    current.decided = true;
    setDecision(choice);
    if (choice === 'approve') onKiApprove?.({ remember: remember && preference });
    else onKiDeny?.();
  }

  return (
    <ConfirmationModal
      testID={request.testID}
      heading={heading}
      identifier={action ? <Text style={actionText}>{action}</Text> : undefined}
      requested={!dismissed}
      closeLabel={localized(
        'closeLabel',
        closeLabel.trim() ||
          resolveKiConfirmationProps({ heading, action, approveLabel, denyLabel }).closeLabel,
      )}
      onClose={() => {
        setDismissed(true);
      }}
    >
      {(closing) => (
        <View style={{ direction, gap: tokens['ki-confirmation-gap'] }}>
          <OverlayContent style={body}>{children}</OverlayContent>
          {!!consequence && <KiNote tone="warning">{consequence}</KiNote>}
          {isDecisionAvailable(request) && (
            <Suspense fallback={null}>
              <ConfirmationActions
                approveLabel={approveLabel}
                denyLabel={denyLabel}
                tone={tone}
                remember={remember}
                rememberLabel={rememberLabel}
                preference={preference}
                decision={decision}
                report={report}
                setPreference={setPreference}
                closing={closing}
              />
            </Suspense>
          )}
        </View>
      )}
    </ConfirmationModal>
  );
}
