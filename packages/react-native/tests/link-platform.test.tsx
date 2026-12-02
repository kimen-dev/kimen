// @spec:278-react-native-display-primitives
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { KiLink } from '@kimen/react-native/ki-link';
import { tokens } from '@kimen/react-native/theme/onmars/ki-link';
import { renderThemed, styles, themed } from './support.js';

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

it('S5 makes a default-underline link standalone unless the app opts into the text span', async () => {
  const view = await renderThemed(<KiLink href="/catalog">Catalog</KiLink>, { groups: [tokens] });
  expect(styles(screen.getByRole('link', { name: 'Catalog' }))).toMatchObject({
    minWidth: 44,
    minHeight: 44,
  });
  await view.rerender(
    themed(
      <Text>
        <KiLink inline href="/catalog">
          Catalog
        </KiLink>
      </Text>,
      { groups: [tokens] },
    ),
  );
  expect(styles(screen.getByRole('link', { name: 'Catalog' })).minWidth).toBeUndefined();
});
