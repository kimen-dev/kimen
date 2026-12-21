// @native:ki-stepper
// @native:ki-step
// @spec:092-ki-stepper
import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Dimensions, I18nManager, Pressable, Text } from 'react-native';
import { KiStep } from '@kimen/react-native/ki-step';
import { KiStepper } from '@kimen/react-native/ki-stepper';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as step } from '@kimen/react-native/theme/onmars/ki-step';
import { tokens as stepper } from '@kimen/react-native/theme/onmars/ki-stepper';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { android } from './review-support.js';
import { first, hosts, paint, state, styles } from './support.js';

const groups = [stepper, step];
const steps = [
  <KiStep key="account" state="done" href="/account" testID="account-step">
    Account
  </KiStep>,
  <KiStep key="invite" state="current" href="/invite">
    Invite
  </KiStep>,
  <KiStep key="review" description="Verify details">
    Review
  </KiStep>,
  <KiStep key="publish" state="error" testID="last-step">
    Publish
  </KiStep>,
];

const vertical = (items = steps) => (
  <KiStepper label="Setup progress" orientation="vertical">
    {items}
  </KiStepper>
);
const horizontal = (items = steps) => <KiStepper label="Setup progress">{items}</KiStepper>;

async function layout(width: number) {
  await fireEvent(first(hosts('View')), 'layout', { nativeEvent: { layout: { width } } });
}

it('S1 S6 S7 reads authored steps, distinct state labels and native progress in order', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  await renderNavigation(vertical(), groups, { tokens: { 'ki-stepper-done-bg': '#660055' } });
  expect(screen.getByText('Verify details', { includeHiddenElements: true })).toBeOnTheScreen();
  const items = hosts('View').filter((node) => node.props.role === 'listitem');
  expect(items.map((item) => item.props.accessibilityLabel)).toEqual([
    'Invite, Current',
    'Review, Not started',
    'Publish, Error',
  ]);
  expect(items.map((item) => state(item).selected)).toEqual([true, false, false]);
  const completed = screen.getByRole('link', { name: 'Account, Completed' });
  expect(completed).toBeOnTheScreen();
  expect(styles(completed).minHeight).toBe(44);
  const marker = first(
    screen.getByTestId('account-step').queryAll((node) => styles(node).paddingBlockStart === 10),
  );
  expect(
    marker.queryAll((node) => styles(node).width === 24 && styles(node).height === 24),
  ).toHaveLength(1);
  expect(hosts('View').some((node) => styles(node).backgroundColor === '#660055')).toBe(true);
  expect(
    screen.getByRole('progressbar', { name: 'Setup progress' }).props.accessibilityValue,
  ).toEqual({ min: 0, max: 4, now: 2, text: 'Step 2 of 4' });
});

it('S2 S3 S5 S11 S12 reveals a measured compact list and keeps its localized summary current', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const view = await renderNavigation(horizontal(), groups);
  await layout(240);
  expect(screen.queryByRole('link')).toBeNull();
  const summary = screen.getByRole('button', { name: 'Step 2 of 4, Setup progress' });
  await fireEvent(summary, 'accessibilityTap');
  expect(state(summary).expanded).toBe(true);
  expect(screen.getByRole('link', { name: 'Account, Completed' })).toBeOnTheScreen();
  await view.rerender(
    navigationThemed(horizontal([<KiStep key="intro">Welcome</KiStep>, ...steps]), groups),
  );
  expect(screen.getByRole('button', { name: 'Step 3 of 5, Setup progress' })).toBeOnTheScreen();
  await view.rerender(
    navigationThemed(
      <KiStepper label="Configuration" countLabel="{total} étapes">
        <KiStep>Accueil</KiStep>
      </KiStepper>,
      groups,
    ),
  );
  expect(screen.getByRole('button', { name: '1 étapes, Configuration' })).toBeOnTheScreen();
});

it('S4 S8 S9 sends only completed destinations through the router and mirrors a wide row', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const route = jest.fn();
  await renderNavigation(horizontal(), groups, { density: 'touch', onNavigate: route });
  await layout(800);
  expect(styles(first(hosts('View').filter((node) => node.props.role === 'list')))).toMatchObject({
    direction: 'rtl',
    flexDirection: 'row',
  });
  const account = screen.getByRole('link', { name: 'Account, Completed' });
  expect(styles(account)).toMatchObject({ minWidth: 44, minHeight: 44 });
  expect(screen.getAllByRole('link')).toHaveLength(1);
  await fireEvent.press(account);
  expect(route.mock.calls).toEqual([['/account']]);
});

it('S13 S14 S15 S16 leaves an authored native link with its own destination, name and appearance', async () => {
  const author = jest.fn();
  const route = jest.fn();
  await renderNavigation(
    vertical([
      <KiStep key="account" state="current" href="/unused">
        <Pressable accessibilityRole="link" style={{ backgroundColor: '#225511' }} onPress={author}>
          <Text>Account</Text>
        </Pressable>
      </KiStep>,
    ]),
    groups,
    { onNavigate: route },
  );
  const link = screen.getByRole('link', { name: 'Account' });
  expect(screen.getAllByRole('link')).toHaveLength(1);
  await fireEvent.press(link);
  expect(author).toHaveBeenCalledTimes(1);
  expect(route).not.toHaveBeenCalled();
  expect(styles(link).backgroundColor).toBe('#225511');
  expect(state(link).selected).toBe(true);
});

it.each(['ios', 'android'])(
  'verification 6 a styled passive label is represented once on %s',
  async (platform) => {
    if (platform === 'android') android();
    await renderNavigation(
      <KiStepper label="Setup" orientation="vertical">
        <KiStep state="current">
          <Text style={{ fontWeight: 'bold' }}>Invite</Text>
        </KiStep>
      </KiStepper>,
      groups,
    );
    expect(screen.getByText('Invite', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.queryByText('Invite')).toBeNull();
    expect(
      hosts('View').filter(({ props }) => props.accessibilityLabel === 'Invite, Current'),
    ).toHaveLength(1);
  },
);

it('S10 keeps both status glyphs and distinct current and upcoming marker outlines in increased contrast', async () => {
  await renderNavigation(vertical(), groups, { theme: increasedTheme });
  const palette = stepper.select({ increasedContrast: true });
  const current = palette['ki-stepper-current-border'];
  const upcoming = palette['ki-stepper-upcoming-border'];
  const marks = hosts('View')
    .map(styles)
    .filter((node) => node.borderWidth === palette['ki-stepper-stroke']);
  expect(marks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        borderColor: current,
        backgroundColor: palette['ki-stepper-current-bg'],
      }),
      expect.objectContaining({
        borderColor: upcoming,
        backgroundColor: palette['ki-stepper-upcoming-bg'],
      }),
    ]),
  );
  const page = increasedTheme().tokens['ki-surface-base'];
  const currentMark = marks.find(
    ({ borderColor, backgroundColor }) =>
      borderColor === current && backgroundColor === palette['ki-stepper-current-bg'],
  );
  const upcomingMark = marks.find(({ borderColor }) => borderColor === upcoming);
  expect(
    formContrast(String(current), String(currentMark?.backgroundColor), page),
  ).toBeGreaterThanOrEqual(3);
  expect(
    formContrast(String(upcoming), String(upcomingMark?.backgroundColor), page),
  ).toBeGreaterThanOrEqual(3);
  expect(current).not.toBe(upcoming);
  expect(hosts('RNSVGPath')).toHaveLength(1);
  expect(hosts('RNSVGCircle')).toHaveLength(1);
  expect(hosts('RNSVGGroup').map(({ props }) => paint(props.stroke))).toEqual([
    paint(palette['ki-stepper-done-fg']),
    paint(palette['ki-stepper-error-fg']),
  ]);
});

it('S6 S15 keeps native focus visible on the compact summary and completed links', async () => {
  android();
  await renderNavigation(horizontal(), groups, { tokens: { 'ki-focus-ring-color': '#226699' } });
  await layout(240);
  const summary = screen.getByRole('button', { name: 'Step 2 of 4, Setup progress' });
  await fireEvent(summary, 'focus');
  expect(styles(summary)).toMatchObject({ outlineColor: '#226699', outlineWidth: 2 });
  await fireEvent(summary, 'blur');
  expect(styles(summary).outlineWidth).toBeUndefined();

  await fireEvent.press(summary);
  const link = screen.getByRole('link', { name: 'Account, Completed' });
  await fireEvent(link, 'focus');
  expect(styles(link)).toMatchObject({ outlineColor: '#226699', outlineWidth: 2 });
  await fireEvent(link, 'blur');
  expect(styles(link).outlineWidth).toBeUndefined();
});

it('S1 S7 keeps interpolated labels in native Text and uses muted upcoming ink', async () => {
  await renderNavigation(
    <KiStepper label="Review progress" orientation="vertical">
      <KiStep state="upcoming">Review {2}</KiStep>
    </KiStepper>,
    groups,
  );
  expect(styles(screen.getByText('Review 2', { includeHiddenElements: true })).color).toBe(
    '#5e5953',
  );
});

it('S1 S8 uses flexible horizontal connectors and reveals a compact list when steps cannot fit', async () => {
  await renderNavigation(horizontal(), groups);
  await layout(800);
  const lines = hosts('View')
    .map(styles)
    .filter((style) => style.height === 2 && style.flexGrow === 1);
  expect(lines).toHaveLength(3);
  expect(styles(screen.getByTestId('last-step')).flexGrow).toBe(1);
  await layout(360);
  expect(screen.getByRole('button', { name: 'Step 2 of 4, Setup progress' })).toBeOnTheScreen();
});

it('S10 keeps scaled numeric markers square and S11 suppresses press scaling with reduced motion', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 2 });
  await renderNavigation(horizontal(), groups, {
    tokens: { 'ki-typography-line-height-caption-2': 32, 'ki-state-layer-pressed': '#112233' },
    theme: (options) => increasedTheme({ ...options, reducedMotion: true }),
  });
  await layout(800);
  const number = screen.getByText('2', { includeHiddenElements: true });
  if (!number.parent) throw new Error('Expected the numeric marker');
  expect(styles(number.parent)).toMatchObject({ height: 68, width: 68 });
  const link = screen.getByRole('link', { name: 'Account, Completed' });
  await fireEvent(link, 'pressIn');
  const paint = first(link.queryAll((node) => styles(node).backgroundColor === '#112233'));
  expect(styles(paint).transform).toBeUndefined();
  expect(styles(link).minHeight).toBe(44);
});

it.each([false, true])(
  'S11 paints the compact summary during a press and restores its resting state (reduced motion=%s)',
  async (reducedMotion) => {
    await renderNavigation(horizontal(), groups, {
      tokens: { 'ki-state-layer-pressed': '#112233' },
      theme: (settings) => selectNativeTheme({ ...settings, reducedMotion }),
    });
    await layout(240);
    const summary = screen.getByRole('button', { name: 'Step 2 of 4, Setup progress' });
    await fireEvent(summary, 'pressIn');
    const paint = first(summary.queryAll((node) => styles(node).backgroundColor === '#112233'));
    expect(styles(paint).transform).toEqual(reducedMotion ? undefined : [{ scale: 0.98 }]);
    expect(styles(summary).minHeight).toBe(44);
    await fireEvent(summary, 'pressOut');
    expect(summary.queryAll((node) => styles(node).backgroundColor === '#112233')).toHaveLength(0);
  },
);
