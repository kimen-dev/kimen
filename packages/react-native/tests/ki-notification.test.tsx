// @native:ki-notification
// @spec:198-ki-notification-center
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { KiNotification } from '@kimen/react-native/ki-notification';
import { KiNotificationCenter } from '@kimen/react-native/ki-notification-center';
import { compositeTests } from './composite-support.js';
import { action, material, styles, first } from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests('ki-notification-center');

it('S4 S5 S6 S8 supplies a single accessible notification with the authored title, body and action', async () => {
  const select = jest.fn();
  const widget = (
    <KiNotificationCenter open onKiSelect={select}>
      <KiNotification value="incident" heading="Incident" time="10:32" actionLabel="Details">
        Service recovered
      </KiNotification>
    </KiNotificationCenter>
  );
  const name = 'Incident Service recovered 10:32, unread';
  const view = await renderOverlay(widget);
  const fill = styles(action(name)).backgroundColor;
  expect(action(name).props.accessibilityActions).toEqual([
    { name: 'kimen.action.0', label: 'Details' },
  ]);
  await fireEvent(action(name), 'accessibilityAction', {
    nativeEvent: { actionName: 'kimen.action.0' },
  });
  expect(select).toHaveBeenCalledTimes(1);
  expect(select).toHaveBeenCalledWith({ id: 'incident', value: 'open' });
  await view.rerender(overlayTheme(widget, { theme: material, scheme: 'dark' }));
  expect(styles(action(name)).backgroundColor).not.toBe(fill);
});

it.each([
  { scheme: 'light', increasedContrast: false },
  { scheme: 'dark', increasedContrast: false },
  { scheme: 'light', increasedContrast: true },
  { scheme: 'dark', increasedContrast: true },
  { theme: material, scheme: 'light', increasedContrast: false },
  { theme: material, scheme: 'dark', increasedContrast: false },
  { theme: material, scheme: 'light', increasedContrast: true },
  { theme: material, scheme: 'dark', increasedContrast: true },
] as const)(
  'S5 S6 S8 distinguishes notification text roles and frames both leading graphics in %j',
  async (settings) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 2 });
    await renderOverlay(
      <KiNotificationCenter
        open
        items={[
          {
            id: 'person',
            actor: 'AG',
            title: 'Mention',
            body: 'Review palette',
            time: 'Now',
            read: false,
          },
          { id: 'system', title: 'Report', time: 'Yesterday', read: true },
        ]}
      />,
      settings,
    );
    const title = styles(screen.getByText('Mention'));
    const read = styles(screen.getByText('Report'));
    const body = styles(screen.getByText('Review palette'));
    const time = styles(screen.getByText('Now'));
    expect(read.color).toBe(body.color);
    expect(time.color).toBe(body.color);
    expect(title.color).not.toBe(body.color);
    expect(Number(time.fontSize)).toBeLessThan(Number(body.fontSize));
    expect(Number(title.fontWeight)).toBeGreaterThan(Number(body.fontWeight));
    const person = action('AG Mention Review palette Now, unread');
    const system = action('Report Yesterday');
    const initials = within(person).getByText('AG', { includeHiddenElements: true });
    const avatar = initials.parent;
    if (!avatar) throw new Error('Expected actor avatar');
    expect(styles(avatar)).toMatchObject({ width: 44, height: 44 });
    expect(styles(avatar).borderRadius).toBeGreaterThanOrEqual(22);
    expect(Number(styles(initials).maxWidth)).toBeLessThan(44);
    const tile = first(
      system.queryAll(
        (node) => node.type === 'View' && styles(node).width === 32 && styles(node).height === 32,
      ),
    );
    expect(styles(tile).borderRadius).toBe(8);
    expect(first(tile.queryAll((node) => node.type.startsWith('RNSVGSvgView'))).props.bbWidth).toBe(
      16,
    );
    expect(styles(person).alignItems).toBe('flex-start');
    expect(
      person.queryAll(
        (node) =>
          node.type === 'View' &&
          styles(node).width === 8 &&
          styles(node).height === 8 &&
          styles(node).marginBlockStart === 4,
      ),
    ).toHaveLength(1);
    expect(screen.queryByRole('image')).toBeNull();
  },
);

it('S4 paints the keyboard-only secondary action with the Material 3 neutral pill', async () => {
  await renderOverlay(
    <KiNotificationCenter
      open
      items={[
        {
          id: 'system',
          title: 'Deploy failed',
          read: false,
          actions: [{ id: 'logs', label: 'View logs' }],
        },
      ]}
    />,
    { theme: material, scheme: 'light' },
  );
  const button = first(
    screen.container.queryAll(
      (node) => node.type === 'View' && node.props.accessibilityLabel === 'View logs',
    ),
  );
  expect(button.props.focusable).toBe(true);
  expect(styles(button)).toMatchObject({
    backgroundColor: '#f3edf7cc',
    borderColor: '#ffffff00',
    borderRadius: 9999,
    minHeight: 44,
  });
  const label = screen.getByText('View logs', { includeHiddenElements: true });
  expect(styles(label)).toMatchObject({ fontSize: 12, fontWeight: 500 });
});

it('S5 S8 shares the framed, top-aligned visual roles for a standalone notification', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  await renderOverlay(
    <KiNotification value="incident" heading="Incident" time="10:32" actor="AG" testID="row">
      Service recovered
    </KiNotification>,
  );
  const row = screen.getByTestId('row');
  expect(styles(row).alignItems).toBe('flex-start');
  expect(styles(screen.getByText('Service recovered')).color).toBe('#5e5953');
  expect(styles(screen.getByText('10:32')).fontSize).toBe(11);
  const avatar = within(row).getByText('AG', { includeHiddenElements: true }).parent;
  if (!avatar) throw new Error('Expected actor avatar');
  expect(styles(avatar)).toMatchObject({ width: 32, height: 32 });
  expect(styles(avatar).borderRadius).toBeGreaterThanOrEqual(16);
});
