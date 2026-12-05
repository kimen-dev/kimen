import { Text } from 'react-native';
import { CompositeAction } from './composite-action.js';
import { useThemeContext } from './theme-context.js';

interface ConversationDeleteActionProps {
  confirmation: string;
  label: string;
  fill: string;
  ink: string;
  disabled: boolean;
  onActivate: () => void;
}

export function ConversationDeleteAction({
  confirmation,
  label,
  fill,
  ink,
  disabled,
  onActivate,
}: ConversationDeleteActionProps) {
  const { tokens } = useThemeContext().value;
  return (
    <>
      <Text style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>
        {confirmation}
      </Text>
      <CompositeAction
        label={label}
        paint={{ fill, ink }}
        disabled={disabled}
        onActivate={onActivate}
      >
        {(color) => <Text style={{ color }}>{label}</Text>}
      </CompositeAction>
    </>
  );
}
