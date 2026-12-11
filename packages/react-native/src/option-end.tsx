import type { ReactElement, ReactNode } from 'react';
import { Text } from 'react-native';

import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';

/** The status word or badge after an option's label, in the end ink and size. */
export function OptionEnd({ children }: { readonly children: ReactNode }): ReactElement {
  const { tokens, boldText } = useComponentTheme('ki-option');
  const style = {
    color: tokens['ki-option-end-fg'],
    fontFamily: tokens['ki-typography-family-base'],
    fontSize: tokens['ki-option-end-font-size'],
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
