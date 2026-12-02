// @native:ki-counter
// @spec:072-ki-counter
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiCounter } from '@kimen/react-native/ki-counter';
import { KiStatus } from '@kimen/react-native/ki-status';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as counter } from '@kimen/react-native/theme/onmars/ki-counter';
import { tokens as status } from '@kimen/react-native/theme/onmars/ki-status';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const options = { groups: [avatar, counter, status], scheme: 'light' as const };
const hidden = { includeHiddenElements: true };

it('S3 S10 S12 anchors digits and full-diameter dots at distinct avatar edges', async () => {
  const optionsWithPortrait = { ...options, tokens: { 'ki-avatar-radius': 100 } };
  const display = (dot: boolean) => (
    <KiAvatar
      label="Ana García, 12 pending"
      counter={<KiCounter dot={dot} value={12} />}
      status={<KiStatus label="Online" tone="success" ring />}
    />
  );
  const view = await renderThemed(display(false), optionsWithPortrait);
  expect(screen.getByRole('image', { name: 'Ana García, 12 pending' })).toBeOnTheScreen();
  expect(screen.getByRole('image', { name: 'Online' })).toBeOnTheScreen();
  expect(screen.queryByText('12')).toBeNull();
  const slot = () =>
    first(
      hosts('View').filter(
        (node) =>
          styles(node).position === 'absolute' && node.props.accessibilityElementsHidden === true,
      ),
    );
  expect(styles(slot())).toMatchObject({ top: 0, end: 0 });
  expect(screen.getByText('12', hidden)).toBeOnTheScreen();
  await view.rerender(themed(display(true), optionsWithPortrait));
  const diameter = Number(counter.select({})['ki-counter-dot-size']);
  const expected =
    (Number(avatar.select({})['ki-avatar-md-size']) / 2) * (1 - Math.SQRT1_2) - diameter / 2;
  expect(styles(slot()).end).toBeCloseTo(expected);
  expect(styles(slot()).bottom).toBeCloseTo(expected);
  expect(
    styles(first(hosts('View').filter((node) => styles(node).minWidth === diameter))),
  ).toMatchObject({ minWidth: diameter, minHeight: diameter });
  expect(screen.queryByText('12', hidden)).toBeNull();
});
