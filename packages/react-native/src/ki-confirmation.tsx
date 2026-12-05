import {
  canReportDecision,
  hasText,
  isDecisionAvailable,
} from '#kimen-shared/ki-confirmation-decision';
import { useLayoutEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { useAnnouncement } from './activity.js';
import { buttonText } from './button-text.js';
import { Control, controlTone, controlVariant } from './control.js';
import { useFeedbackAnnouncement } from './feedback-announcement.js';
import { resolveKiButtonProps } from './generated/ki-button.js';
import type { KiConfirmationProps } from './generated/ki-confirmation.js';
import { resolveKiConfirmationProps } from './generated/ki-confirmation.js';
import { KiCheckbox } from './ki-checkbox.js';
import { KiDialog } from './ki-dialog.js';
import { OverlayClosing } from './overlay-closing.js';
import { OverlayContent } from './overlay-content.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiConfirmationProps } from './generated/ki-confirmation.js';

const { loadingLabel, size, tone: defaultTone } = resolveKiButtonProps({});

function DecisionButton({
  label,
  primary,
  tone,
  loading = false,
  disabled,
  onActivate,
}: {
  label: string;
  primary?: boolean;
  tone?: KiConfirmationProps['tone'];
  loading?: boolean;
  disabled: boolean;
  onActivate: () => void;
}) {
  const theme = useComponentTheme('ki-button', 'ki-spinner');
  useAnnouncement(loading && !disabled ? loadingLabel : undefined);
  return (
    <Control
      variant={controlVariant(primary ? 'primary' : 'secondary', 'ki-button', theme.theme)}
      tone={controlTone(tone ?? defaultTone)}
      size={size}
      role="button"
      disabled={disabled}
      loading={loading}
      onActivate={onActivate}
    >
      {(ink) => buttonText(theme, size, ink, label)}
    </Control>
  );
}

export function KiConfirmation(props: KiConfirmationProps) {
  const request = resolveKiConfirmationProps(props);
  const {
    action,
    approveLabel,
    approvedLabel,
    children,
    closeLabel,
    consequence,
    denyLabel,
    deniedLabel,
    expiredLabel,
    heading,
    onKiApprove,
    onKiDeny,
    remember,
    rememberLabel,
    resolvedAt,
    resolvedBy,
    state,
    tone,
  } = request;
  const { direction, tokens } = useComponentTheme('ki-confirmation');
  const context = useThemeContext();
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
    color: tokens['ki-confirmation-supporting-fg'],
    fontFamily: tokens['ki-typography-family-mono'],
  };
  if (outcome !== undefined) {
    return (
      <View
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

  const dialogTokens = {
    ...context.value.tokens,
    'ki-dialog-fullscreen-bg': tokens['ki-confirmation-bg'],
    'ki-dialog-fullscreen-fg': ink,
    'ki-dialog-heading-font-family': tokens['ki-confirmation-heading-font-family'],
  };
  return (
    <Theme.Provider value={{ ...context, value: { ...context.value, tokens: dialogTokens } }}>
      <KiDialog
        heading={heading}
        open={!dismissed}
        fullscreen="always"
        closeLabel={closeLabel}
        onKiRequestClose={({ reason }) => {
          if (reason !== 'method') return false;
          setDismissed(true);
        }}
      >
        <OverlayClosing.Consumer>
          {(closing) => (
            <View style={{ direction, gap: tokens['ki-confirmation-gap'] }}>
              {!!action && <Text style={actionText}>{action}</Text>}
              <OverlayContent style={body}>{children}</OverlayContent>
              {!!consequence && (
                <Text
                  style={{
                    ...body,
                    color: tokens['ki-text-warning-high-em'],
                    backgroundColor: tokens['ki-surface-warning-tint'],
                    padding: tokens['ki-confirmation-padding'],
                    borderRadius: tokens['ki-confirmation-radius'],
                  }}
                >
                  {consequence}
                </Text>
              )}
              {isDecisionAvailable(request) && (
                <>
                  {remember && (
                    <KiCheckbox
                      checked={preference}
                      disabled={decision !== undefined}
                      onChange={(detail) => {
                        if (!closing?.current) setPreference(detail.checked);
                      }}
                    >
                      {rememberLabel}
                    </KiCheckbox>
                  )}
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: tokens['ki-confirmation-inline-gap'],
                    }}
                  >
                    <DecisionButton
                      label={denyLabel}
                      disabled={decision !== undefined}
                      onActivate={() => {
                        if (!closing?.current) report('deny');
                      }}
                    />
                    <DecisionButton
                      label={approveLabel}
                      primary
                      tone={tone}
                      loading={decision === 'approve'}
                      disabled={decision === 'deny'}
                      onActivate={() => {
                        if (!closing?.current) report('approve');
                      }}
                    />
                  </View>
                </>
              )}
            </View>
          )}
        </OverlayClosing.Consumer>
      </KiDialog>
    </Theme.Provider>
  );
}
