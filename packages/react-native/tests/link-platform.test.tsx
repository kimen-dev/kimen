// @spec:278-react-native-display-primitives
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiLink } from '@kimen/react-native/ki-link';
import { tokens } from '@kimen/react-native/theme/onmars/ki-link';
import { renderThemed } from './support.js';

it('S3 sends a standalone accessibility tap through the single native activation path', async () => {
  const onNavigate = jest.fn();
  const onClick = jest.fn();
  await renderThemed(
    <KiLink href="/activity" underline="hover" onClick={onClick}>
      Activity
    </KiLink>,
    {
      groups: [tokens],
      onNavigate,
    },
  );
  await fireEvent(screen.getByRole('link', { name: 'Activity' }), 'accessibilityTap');
  expect(onNavigate).toHaveBeenCalledTimes(1);
  expect(onNavigate).toHaveBeenCalledWith('/activity');
  expect(onClick).toHaveBeenCalledTimes(1);
});
