import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Text } from 'react-native';

import { DisclosureAction, useDisclosure } from '../src/ai-disclosure.js';
import { render } from '@testing-library/react-native';
import { KimenThemeProvider } from '../src/theme.js';
import { selectNativeTheme } from '../src/generated/tokens/onmars.js';

function themed(view: ReactElement) {
  return <KimenThemeProvider theme={selectNativeTheme}>{view}</KimenThemeProvider>;
}

it('toggles from the most recent activation and synchronizes a new application value', async () => {
  const changed = jest.fn();
  function Example({ open }: { open?: boolean }) {
    const [expanded, toggle] = useDisclosure(open, false, changed);
    return (
      <DisclosureAction label="Inspect" expanded={expanded} onActivate={toggle}>
        <Text>Inspect</Text>
      </DisclosureAction>
    );
  }
  const view = await render(themed(<Example />));
  const button = screen.getByRole('button', { name: 'Inspect' });
  const activate = button.props.onAccessibilityTap as (() => void) | undefined;
  if (typeof activate !== 'function') throw new Error('Expected the accessibility action');
  await act(() => {
    activate();
    activate();
  });
  expect(changed).not.toHaveBeenCalled();
  expect(button.props.accessibilityState).toMatchObject({ expanded: false });
  await view.rerender(themed(<Example open />));
  expect(button.props.accessibilityState).toMatchObject({ expanded: true });
  await fireEvent.press(button);
  expect(button.props.accessibilityState).toMatchObject({ expanded: false });
  expect(changed.mock.calls).toEqual([[false]]);
});
