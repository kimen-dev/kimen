import { View } from 'react-native';
import { useAnnouncement } from './activity.js';
import { buttonText } from './button-text.js';
import { Control, controlTone, controlVariant } from './control.js';
import { resolveKiButtonProps } from './generated/ki-button.js';
import type { KiConfirmationProps } from './generated/ki-confirmation.js';
import { KiCheckbox } from './ki-checkbox.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import { useComponentTheme } from './theme-context.js';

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

export function ConfirmationActions({
  approveLabel,
  denyLabel,
  tone,
  remember,
  rememberLabel,
  preference,
  decision,
  report,
  setPreference,
  closing,
}: {
  approveLabel: string;
  denyLabel: string;
  tone: NonNullable<KiConfirmationProps['tone']>;
  remember: boolean;
  rememberLabel: string;
  preference: boolean;
  decision: 'approve' | 'deny' | undefined;
  report: (choice: 'approve' | 'deny') => void;
  setPreference: (value: boolean) => void;
  closing: OverlayClosingRef;
}) {
  const { tokens } = useComponentTheme('ki-confirmation');
  return (
    <>
      {remember && (
        <KiCheckbox
          checked={preference}
          disabled={decision !== undefined}
          onChange={(detail) => {
            if (!closing.current) setPreference(detail.checked);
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
            if (!closing.current) report('deny');
          }}
        />
        <DecisionButton
          label={approveLabel}
          primary
          tone={tone}
          loading={decision === 'approve'}
          disabled={decision === 'deny'}
          onActivate={() => {
            if (!closing.current) report('approve');
          }}
        />
      </View>
    </>
  );
}
