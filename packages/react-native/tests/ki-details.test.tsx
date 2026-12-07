// @native:ki-details
// @spec:085-ki-details
import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, I18nManager, Text } from 'react-native';
import { KiDetails } from '@kimen/react-native/ki-details';
import { tokens } from '@kimen/react-native/theme/onmars/ki-details';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { first, hosts, state, styles } from './support.js';

const groups = [tokens];
const question = 'Workspace settings';

it('S1 S7 S17 expands and collapses once per activation and reports each resulting state', async () => {
  const toggle = jest.fn();
  await renderNavigation(
    <KiDetails summary={question} onKiToggle={toggle}>
      <Text>Guests can read</Text>
    </KiDetails>,
    groups,
  );
  const summary = screen.getByRole('button', { name: question });
  expect(screen.queryByText('Guests can read')).toBeNull();
  await fireEvent(summary, 'accessibilityTap');
  expect(screen.getByText('Guests can read')).toBeOnTheScreen();
  expect(state(summary).expanded).toBe(true);
  await fireEvent.press(summary);
  expect(screen.queryByText('Guests can read')).toBeNull();
  expect(toggle.mock.calls).toEqual([[{ open: true }], [{ open: false }]]);
});

it('S2 S3 S8 honors host state changes and keeps a disabled summary out of hardware traversal', async () => {
  const toggle = jest.fn();
  const detail = (open: boolean) => (
    <KiDetails summary={question} disabled open={open} onKiToggle={toggle}>
      <Text>Guests can read</Text>
    </KiDetails>
  );
  const view = await renderNavigation(detail(true), groups);
  const summary = screen.getByRole('button', { name: question, disabled: true });
  expect(summary.props.focusable).toBe(false);
  await fireEvent.press(summary);
  expect(screen.getByText('Guests can read')).toBeOnTheScreen();
  await view.rerender(navigationThemed(detail(false), groups));
  expect(screen.queryByText('Guests can read')).toBeNull();
  await view.rerender(navigationThemed(detail(true), groups));
  expect(screen.getByText('Guests can read')).toBeOnTheScreen();
  expect(toggle).not.toHaveBeenCalled();
});

it('S9 S11 S12 S13 S15 S19 S20 S22 exposes the rich summary and theme under RTL and reduced motion', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await renderNavigation(
    <>
      <KiDetails
        summary={question}
        summarySlot={<Text accessibilityRole="header">{question}</Text>}
      >
        <Text>Guests can read</Text>
      </KiDetails>
      <KiDetails summary="Permissions">
        <Text>Access</Text>
      </KiDetails>
    </>,
    groups,
    {
      density: 'touch',
      tokens: { 'ki-details-bg': '#ababab', 'ki-details-body-padding-block-start': 26 },
    },
  );
  const rich = screen.getByRole('button', { name: question });
  const plain = screen.getByRole('button', { name: 'Permissions' });
  expect(styles(rich)).toMatchObject({ direction: 'rtl', flexDirection: 'row' });
  expect(styles(rich).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(plain).minHeight).toBe(styles(rich).minHeight);
  expect(styles(first(hosts('View')))).toMatchObject({
    backgroundColor: '#ababab',
    borderRadius: 14,
  });
  await fireEvent.press(rich);
  expect(screen.getByText('Guests can read')).toBeOnTheScreen();
  expect(hosts('View').some((node) => styles(node).paddingBlockStart === 26)).toBe(true);
});

it('S16 named peers share exclusivity within a theme scope', async () => {
  const close = jest.fn();
  await renderNavigation(
    <>
      <KiDetails name="faq" summary="Permissions" open onKiToggle={close}>
        <Text>Permission answer</Text>
      </KiDetails>
      <KiDetails name="faq" summary="Exports">
        <Text>Export answer</Text>
      </KiDetails>
      {navigationThemed(
        <KiDetails name="faq" summary="Other" open>
          <Text>Other answer</Text>
        </KiDetails>,
        groups,
      )}
    </>,
    groups,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Exports' }));
  expect(screen.queryByText('Permission answer')).toBeNull();
  expect(screen.getByText('Export answer')).toBeOnTheScreen();
  expect(screen.getByText('Other answer')).toBeOnTheScreen();
  expect(close.mock.calls).toEqual([[{ open: false }]]);
});

it('S11 paints the configured summary and gradient while the pointer is over it', async () => {
  const onKiToggle = jest.fn();
  await renderNavigation(
    <KiDetails summary={question} onKiToggle={onKiToggle}>
      <Text>Settings</Text>
    </KiDetails>,
    groups,
    {
      tokens: {
        'ki-details-summary-hover-bg': '#223344',
        'ki-details-summary-hover-fg': '#334455',
        'ki-details-bg-image': {
          angle: 90,
          stops: [
            { offset: 0, color: '#112233' },
            { offset: 1, color: '#445566' },
          ],
        },
      },
    },
  );
  const summary = screen.getByRole('button', { name: question });
  await fireEvent(summary, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(summary).backgroundColor).toBe('#223344');
  expect(styles(screen.getByText(question)).color).toBe('#334455');
  expect(
    hosts('View').some((node) => styles(node).experimental_backgroundImage !== undefined),
  ).toBe(true);
  expect(onKiToggle).not.toHaveBeenCalled();
});

it('S14 paints a distinct disclosure edge and keyboard focus indicator in increased contrast', async () => {
  await renderNavigation(<KiDetails summary={question}>Guests can read</KiDetails>, groups, {
    theme: increasedTheme,
  });
  const summary = screen.getByRole('button', { name: question });
  await fireEvent(summary, 'focus');
  const page = increasedTheme().tokens['ki-surface-base'];
  const fill = tokens.select({ increasedContrast: true })['ki-details-bg'];
  expect(
    formContrast(String(styles(summary).outlineColor), String(fill), page),
  ).toBeGreaterThanOrEqual(3);
  const edge = first(hosts('View').filter((node) => styles(node).borderWidth !== undefined));
  expect(formContrast(String(styles(edge).borderColor), String(fill), page)).toBeGreaterThanOrEqual(
    3,
  );
});
