import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRef, useState } from 'react';
import type { View } from 'react-native';
import { Pressable, Text } from 'react-native';
import type { ComponentRef } from 'react';
import { PickerModal } from '../src/picker-modal.js';
import { modal } from './overlay-support.js';
import { KimenThemeProvider } from '../src/theme.js';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';

it('routes native dismissal through the closed state and keeps rows individually reachable', async () => {
  const close = jest.fn();
  function Example() {
    const opener = useRef<ComponentRef<typeof View>>(null);
    const [open, setOpen] = useState(true);
    return (
      <>
        <Pressable ref={opener} accessibilityRole="button" accessibilityLabel="Region" />
        <PickerModal
          open={open}
          label="Region"
          closeLabel="Dismiss"
          opener={opener}
          onClose={() => {
            close();
            setOpen(false);
          }}
        >
          <Pressable role="option" accessible accessibilityLabel="Europe">
            <Text>Europe</Text>
          </Pressable>
        </PickerModal>
      </>
    );
  }
  await render(
    <KimenThemeProvider theme={selectNativeTheme}>
      <Example />
    </KimenThemeProvider>,
  );
  expect(screen.getByRole('option', { name: 'Europe' })).toBeTruthy();
  await fireEvent(modal(), 'requestClose');
  expect(close).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('option')).toBeNull();
});
