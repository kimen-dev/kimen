import type { ReactElement, ReactNode } from 'react';
import { Text } from 'react-native';

import { overlayTextRuns } from './overlay-text.js';
import type { NativeTokens } from './generated/theme-types.js';
import { useComponentTheme } from './theme-context.js';

/** The status word or badge after an option's label, in the end ink and size. */
export function OptionEnd({ children }: { readonly children: ReactNode }): ReactElement {
  // The option's own tokens are optional: end content needs no extra theme group.
  const theme = useComponentTheme();
  const { boldText, typography } = theme;
  const tokens: Partial<NativeTokens> & Pick<NativeTokens, 'ki-typography-family-base'> =
    theme.tokens;
  const caption = typography['caption-1'];
  const style = {
    color: tokens['ki-option-end-fg'] ?? tokens['ki-text-med-em'],
    fontFamily: tokens['ki-typography-family-base'],
    fontSize: tokens['ki-option-end-font-size'] ?? caption.fontSize,
    fontWeight: boldText ? tokens['ki-typography-weight-body-bold'] : undefined,
  };
  return (
    <>
      {overlayTextRuns(children).map((run, index) =>
        typeof run === 'string' ? (
          <Text key={index} style={style}>
            {run}
          </Text>
        ) : (
          run.node
        ),
      )}
    </>
  );
}
