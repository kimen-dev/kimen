// @native:ki-notification-center
// @spec:198-ki-notification-center
import { formComposite, formContrast } from '../src/form-contrast.js';
import { themeSelector } from './theme-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform, Pressable, Text, View } from 'react-native';

import { KiNotification } from '@kimen/react-native/ki-notification';
import { KiNotificationCenter } from '@kimen/react-native/ki-notification-center';
import { compositeTests } from './composite-support.js';
import {
  first,
  action,
  material,
  mockScreenReaderTarget,
  modal,
  modalContainer,
  queuedSpeech,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests('ki-notification-center');

const feed = [
  {
    id: 'release',
    title: 'Release notes',
    group: 'Today',
    read: false,
    actions: [{ id: 'archive', label: 'Archive' }],
  },
  { id: 'build', title: 'Build status', group: 'Yesterday', read: true, mention: true },
];

it.each([true, false])(
  'S10 S11 requests screen-reader entry to the native close action with initial open=%s',
  async (initiallyOpen) => {
    const { focus, nativeTag, restore } = mockScreenReaderTarget('Close feed');
    const hardware = jest
      .spyOn((View as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
      .mockClear();
    const center = (open: boolean) => (
      <KiNotificationCenter open={open} closeLabel="Close feed" items={feed} />
    );
    try {
      const view = await renderOverlay(center(initiallyOpen));
      if (!initiallyOpen) await view.rerender(overlayTheme(center(true)));
      expect(screen.getByTestId('kimen-composite-sheet').props).toMatchObject({
        role: 'dialog',
        accessibilityLabel: 'Notifications',
      });
      expect(focus).not.toHaveBeenCalled();
      await fireEvent(modal(), 'show');
      expect(focus).toHaveBeenCalledWith(nativeTag);
      expect(hardware).not.toHaveBeenCalled();
    } finally {
      restore();
    }
  },
);

it.each([true, false])(
  'S13 preserves the keyboard selection and focus feedback when Unread is activated before modal show=%s',
  async (early) => {
    const { focus, nativeTag, restore } = mockScreenReaderTarget('Close feed');
    const center = (open: boolean) => (
      <KiNotificationCenter open={open} closeLabel="Close feed" items={feed} />
    );
    try {
      const view = await renderOverlay(center(true));
      if (!early) {
        await fireEvent(modal(), 'show');
        expect(focus).toHaveBeenCalledWith(nativeTag);
        focus.mockClear();
      }

      const unread = action('Unread · 1');
      expect(unread.props.focusable).toBe(true);
      if (!early) await fireEvent(unread, 'focus');
      await fireEvent(unread, 'click', { currentTarget: unread, target: unread, nativeEvent: {} });
      if (early) {
        await fireEvent(modal(), 'show');
        expect(focus).not.toHaveBeenCalled();
        await fireEvent(unread, 'focus');
      }
      expect(screen.getByRole('button', { name: 'Unread · 1', selected: true })).toBeVisible();
      expect(unread.queryAll((node) => Number(styles(node).borderWidth) > 0)).toHaveLength(2);
      expect(screen.queryByText('Build status')).toBeNull();
      expect(focus).not.toHaveBeenCalled();

      await view.rerender(overlayTheme(center(false)));
      await view.rerender(overlayTheme(center(true)));
      await fireEvent(modal(), 'show');
      expect(focus).toHaveBeenCalledWith(nativeTag);
    } finally {
      restore();
    }
  },
);

it('S13 preserves early filter focus when the modal shows before Unread is activated', async () => {
  const { focus, restore } = mockScreenReaderTarget('Close feed');
  try {
    await renderOverlay(<KiNotificationCenter open closeLabel="Close feed" items={feed} />);

    await fireEvent(action('All'), 'focus');
    await fireEvent(modal(), 'show');
    expect(focus).not.toHaveBeenCalled();

    await fireEvent(action('All'), 'blur');
    const unread = action('Unread · 1');
    await fireEvent(unread, 'focus');
    await fireEvent(unread, 'click', { currentTarget: unread, target: unread, nativeEvent: {} });
    expect(screen.getByRole('button', { name: 'Unread · 1', selected: true })).toBeVisible();
    expect(unread.queryAll((node) => Number(styles(node).borderWidth) > 0)).toHaveLength(2);
    expect(focus).not.toHaveBeenCalled();
  } finally {
    restore();
  }
});

it('S1 S2 S3 S5 groups data, filters it and announces the bulk read result after committing the change', async () => {
  const spoken = queuedSpeech();
  const select = jest.fn<(detail: unknown) => void>(() => {
    expect(screen.queryByRole('button', { name: 'Release notes, unread' })).toBeNull();
  });
  await renderOverlay(<KiNotificationCenter items={feed} onKiSelect={select} />);
  await fireEvent.press(action('Notifications, 1 unread'));
  expect(screen.getByText('Today')).toBeOnTheScreen();
  expect(screen.getByText('Yesterday')).toBeOnTheScreen();
  expect(action('Release notes, unread')).toBeEnabled();
  await fireEvent.press(action('Mentions'));
  expect(action('Build status')).toBeEnabled();
  expect(screen.queryByText('Release notes')).toBeNull();
  await fireEvent.press(action('Unread · 1'));
  expect(screen.getByRole('button', { name: 'Unread · 1', selected: true })).toBeVisible();
  expect(action('Release notes, unread')).toBeEnabled();
  expect(screen.queryByText('Build status')).toBeNull();
  await fireEvent(action('Mark all as read'), 'accessibilityTap');
  expect(screen.getByText('No notifications.')).toBeOnTheScreen();
  expect(select).toHaveBeenCalledWith({ value: 'mark-all-read', readIds: ['release'] });
  expect(spoken).toHaveBeenLastCalledWith('Notifications marked as read: 1.', { queue: true });
});

it('S4 S14 commits read state and keeps inline actions tied to the declared id', async () => {
  const select = jest.fn();
  const view = await renderOverlay(<KiNotificationCenter open items={feed} onKiSelect={select} />);
  expect(styles(action('Release notes, unread')).borderRadius).toBe(8);
  await fireEvent(action('Release notes, unread'), 'accessibilityAction', {
    nativeEvent: { actionName: 'kimen.action.0' },
  });
  expect(select).toHaveBeenLastCalledWith({ value: 'archive', id: 'release' });
  await fireEvent(action('Release notes, unread'), 'accessibilityTap');
  expect(select).toHaveBeenLastCalledWith({
    value: 'release',
    id: 'release',
    readIds: ['release'],
  });
  expect(action('Release notes')).toBeEnabled();
  await view.rerender(
    overlayTheme(
      <KiNotificationCenter open items={[{ ...first(feed), read: true }]} onKiSelect={select} />,
    ),
  );
  await view.rerender(overlayTheme(<KiNotificationCenter open items={feed} onKiSelect={select} />));
  expect(action('Release notes, unread')).toBeEnabled();
  expect(select).toHaveBeenCalledTimes(2);
});

it('S6 S7 S8 S9 accepts native declarations and replaces an external invoker without closing the feed', async () => {
  const bell = (name: string) => (
    <Pressable key={name} accessibilityRole="button" accessibilityLabel={name} />
  );
  const feed = (name: string) => (
    <KiNotificationCenter for={bell(name)}>
      <KiNotification heading="Service available" value="up">
        All checks passed.
      </KiNotification>
    </KiNotificationCenter>
  );
  const view = await renderOverlay(feed('Activity'));
  await fireEvent.press(action('Activity'));
  expect(action('Service available All checks passed., unread')).toBeEnabled();
  const panel = () => screen.getByTestId('kimen-composite-sheet');
  const fill = styles(panel()).backgroundColor;
  await view.rerender(overlayTheme(feed('History'), { theme: material, scheme: 'dark' }));
  expect(styles(panel()).backgroundColor).not.toBe(fill);
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(screen.queryByTestId('kimen-composite-sheet')).toBeNull();
  expect(action('History')).toBeEnabled();
});

it.each(['text', 'nested', 'render prop'] as const)(
  'S9 names an Android disclosure for a %s external bell',
  async (kind) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const plate = (accessibilityLabel?: string) => (
      <KiNotificationCenter
        for={
          <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
            {kind === 'text' ? (
              <Text>Activity</Text>
            ) : kind === 'nested' ? (
              <View>
                <Text>Activity</Text>
              </View>
            ) : (
              () => (
                <View>
                  <Text>Activity</Text>
                </View>
              )
            )}
          </Pressable>
        }
      />
    );
    const view = await renderOverlay(plate());
    expect(action('Activity').props.accessibilityActions).toEqual([
      { name: 'kimen-expand', label: 'Expand Activity' },
    ]);
    await view.rerender(overlayTheme(plate('History')));
    expect(action('History').props.accessibilityActions).toEqual([
      { name: 'kimen-expand', label: 'Expand History' },
    ]);
  },
);

it.each(['onmars', 'material3'] as const)(
  'S6 S10 paints the %s notification panel edge and elevation in increased contrast',
  async (name) => {
    for (const scheme of ['light', 'dark'] as const) {
      const theme = themeSelector(name);
      const view = await renderOverlay(<KiNotificationCenter open items={feed} />, {
        theme,
        scheme,
        increasedContrast: true,
      });
      const { tokens } = theme({ scheme });
      const page = tokens['ki-surface-s0'];
      const scrim = formComposite(tokens['ki-overlay-high-em'], page);
      const { borderColor, backgroundColor, borderWidth, boxShadow } = styles(
        screen.getByTestId('kimen-composite-sheet'),
      );
      const fill = String(backgroundColor);
      const edge = formComposite(String(borderColor), fill);
      expect(borderWidth).toBeGreaterThan(0);
      expect(boxShadow).toBeDefined();
      expect(formContrast(edge, fill, page)).toBeGreaterThanOrEqual(3);
      expect(formContrast(edge, scrim, page)).toBeGreaterThanOrEqual(3);
      await view.unmount();
    }
  },
);
