// @native:ki-button-group
// @spec:083-ki-button-group
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { Animated, Platform, View } from 'react-native';
import { androidDisclosureNode } from './android-disclosure-node.js';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiButtonGroup } from '@kimen/react-native/ki-button-group';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/bold';
import '@kimen/react-native/icons/ellipsis';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { KiTooltip } from '@kimen/react-native/ki-tooltip';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menuMaterial } from '@kimen/react-native/theme/material3/ki-menu';
import { tokens as menuItem } from '@kimen/react-native/theme/onmars/ki-menu-item';
import { tokens as menuItemMaterial } from '@kimen/react-native/theme/material3/ki-menu-item';
import { tokens as tooltip } from '@kimen/react-native/theme/onmars/ki-tooltip';
import { tokens as tooltipMaterial } from '@kimen/react-native/theme/material3/ki-tooltip';
import { tokens } from '@kimen/react-native/theme/onmars/ki-button-group';
import { tokens as tokensMaterial } from '@kimen/react-native/theme/material3/ki-button-group';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { layout, measureFrames, overlayTests } from './overlay-support.js';
import { controlPaint, first, hosts, state, styles } from './support.js';

const groups = [tokens];

it('S1 S2 S3 separates or joins actions and applies the group sizing policy', async () => {
  const view = await renderNavigation(
    <KiButtonGroup label="Editing">
      <KiButton variant="primary" size="sm">
        Undo
      </KiButton>
      <KiButton>Redo</KiButton>
    </KiButtonGroup>,
    groups,
  );
  expect(styles(first(hosts('View'))).gap).toBeGreaterThan(0);
  await view.rerender(
    navigationThemed(
      <KiButtonGroup label="Editing" attached size="lg">
        <KiButton variant="primary" size="sm">
          Undo
        </KiButton>
        <KiButton>Redo</KiButton>
        <KiIconButton label="More options">
          <KiIcon name="ellipsis" />
        </KiIconButton>
      </KiButtonGroup>,
      groups,
    ),
  );
  const undo = screen.getByRole('button', { name: 'Undo' });
  const redo = screen.getByRole('button', { name: 'Redo' });
  const more = screen.getByRole('button', { name: 'More options' });
  expect(styles(undo).minHeight).toBe(styles(redo).minHeight);
  expect(styles(redo).minHeight).toBe(styles(more).minHeight);
  expect(styles(first(hosts('View'))).gap).toBeLessThan(1);
});

it('S5 S6 S7 S8 S9 S11 leaves platform focus to individually named actions', async () => {
  const action = jest.fn();
  const content = (
    <>
      <KiIconButton label="Bold" toggle selected>
        <KiIcon name="bold" />
      </KiIconButton>
      <KiButton disabled onClick={action}>
        Italic
      </KiButton>
      <View role="separator" />
      <KiButton onClick={action}>Underline</KiButton>
    </>
  );
  const view = await renderNavigation(
    <KiButtonGroup label="Formatting" toolbar>
      {content}
    </KiButtonGroup>,
    groups,
    { tokens: { 'ki-button-group-bg': '#fafafa', 'ki-button-group-divider': '#202020' } },
  );
  const root = first(hosts('View'));
  expect(first(hosts('View').filter(({ props }) => props.role === 'toolbar')).props).toMatchObject({
    accessibilityLabel: 'Formatting',
  });
  expect(styles(root)).toMatchObject({ backgroundColor: '#fafafa' });
  expect(hosts('View').some((node) => styles(node).backgroundColor === '#202020')).toBe(true);
  expect(state(screen.getByRole('togglebutton', { name: 'Bold' })).checked).toBe(true);
  const unavailable = screen.getByRole('button', { name: 'Italic', disabled: true });
  expect(unavailable.props.focusable).toBe(false);
  await fireEvent.press(unavailable);
  await fireEvent.press(screen.getByRole('button', { name: 'Underline' }));
  expect(action).toHaveBeenCalledTimes(1);
  await view.rerender(
    navigationThemed(<KiButtonGroup label="Formatting">{content}</KiButtonGroup>, groups),
  );
  expect(
    first(hosts('View').filter(({ props }) => props.role === 'group')).props.accessibilityLabel,
  ).toBe('Formatting');
  expect(screen.getAllByRole('button').map((button) => button.props.focusable)).toEqual([
    false,
    true,
  ]);
});

it('S4 joins the menu anchor to Save and activates only the requested action', async () => {
  const { renderOverlay } = overlayTests(
    [tokens, tokensMaterial],
    [menu, menuMaterial],
    [menuItem, menuItemMaterial],
  );
  const animation = jest.spyOn(Animated, 'timing');
  const save = jest.fn();
  const select = jest.fn();
  await renderOverlay(
    <KiButtonGroup label="Saving" attached size="lg">
      <KiButton variant="primary" onClick={save}>
        Save
      </KiButton>
      <KiMenu
        anchor={
          <KiIconButton label="More save options">
            <KiIcon name="ellipsis" />
          </KiIconButton>
        }
        onKiSelect={select}
      >
        <KiMenuItem value="copy">Save a copy</KiMenuItem>
      </KiMenu>
    </KiButtonGroup>,
  );
  const primary = () => screen.getByRole('button', { name: 'Save' });
  const trigger = () => screen.getByRole('button', { name: 'More save options' });
  expect(state(trigger()).expanded).toBe(false);
  expect(styles(primary()).minHeight).toBe(styles(trigger()).minHeight);
  const primaryPaint = styles(
    first(primary().children.filter((child) => typeof child !== 'string')),
  );
  const triggerPaint = styles(
    first(trigger().children.filter((child) => typeof child !== 'string')),
  );
  expect(primaryPaint.borderTopEndRadius).toBe(0);
  expect(triggerPaint.borderTopStartRadius).toBe(0);
  expect(triggerPaint.backgroundColor).toBe(primaryPaint.backgroundColor);

  await fireEvent.press(trigger(), { nativeEvent: {} });
  expect(state(trigger()).expanded).toBe(true);
  expect(screen.getByTestId('kimen-composite-sheet').props).toMatchObject({
    role: 'menu',
    accessibilityLabel: 'More save options',
  });
  expect(save).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('menuitem', { name: 'Save a copy' }));
  expect(select).toHaveBeenCalledWith({ value: 'copy' });
  expect(state(trigger()).expanded).toBe(false);
  await fireEvent.press(primary());
  expect(save).toHaveBeenCalledTimes(1);
  expect(animation).not.toHaveBeenCalled();
});

it('S2 S10 joins and styles the for trigger of a rich tooltip', async () => {
  const { renderOverlay } = overlayTests([tokens, tokensMaterial], [tooltip, tooltipMaterial]);
  await renderOverlay(
    <KiButtonGroup label="Saving" attached size="lg">
      <KiButton variant="primary">Save</KiButton>
      <KiIconButton label="Undo" />
      <KiTooltip
        heading="Formatting"
        for={<KiIconButton label="Bold" toggle variant="ghost" size="xs" />}
      >
        Apply bold text
      </KiTooltip>
    </KiButtonGroup>,
  );
  const save = screen.getByRole('button', { name: 'Save' });
  const undo = screen.getByRole('button', { name: 'Undo' });
  const bold = screen.getByRole('togglebutton', { name: 'Bold' });
  expect(styles(bold).minHeight).toBe(styles(undo).minHeight);
  expect(controlPaint(bold).backgroundColor).toBe(controlPaint(undo).backgroundColor);
  expect(controlPaint(bold).borderTopStartRadius).toBe(0);
  expect(controlPaint(undo).borderTopEndRadius).toBe(0);
  expect(controlPaint(save).borderTopEndRadius).toBe(0);
  expect(bold.props.accessibilityHint).toBe('Formatting Apply bold text');
});

it('S10 shows the tooltip on focus while keeping the toggle named and pressed on Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const { renderOverlay } = overlayTests([tokens, tokensMaterial], [tooltip, tooltipMaterial]);
  measureFrames([50, 180, 44, 44]);
  const change = jest.fn();
  await renderOverlay(
    <KiButtonGroup label="Formatting" toolbar>
      <KiTooltip label="Bold">
        <KiIconButton label="Bold" toggle selected onKiChange={change}>
          <KiIcon name="bold" />
        </KiIconButton>
      </KiTooltip>
    </KiButtonGroup>,
  );
  const bold = screen.getByRole('togglebutton', { name: 'Bold' });
  expect(state(bold).checked).toBe(true);
  await fireEvent(bold, 'focus');
  const preview = () =>
    screen.getByTestId('kimen-tooltip-preview', { includeHiddenElements: true });
  await fireEvent(preview(), 'layout', layout(60, 30));
  expect(styles(preview()).opacity).toBe(1);
  expect(within(preview()).getByText('Bold', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(change).not.toHaveBeenCalled();
  await fireEvent(bold, 'blur');
  expect(screen.queryByTestId('kimen-tooltip-preview', { includeHiddenElements: true })).toBeNull();
});

it('S10 shows the grouped tooltip on an iOS touch hold without selecting the toggle', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const { renderOverlay } = overlayTests([tokens, tokensMaterial], [tooltip, tooltipMaterial]);
  measureFrames([40, 100, 44, 44]);
  await renderOverlay(
    <KiButtonGroup label="Formatting" attached>
      <KiTooltip label="Bold type">
        <KiIconButton label="Bold" toggle>
          <KiIcon name="bold" />
        </KiIconButton>
      </KiTooltip>
    </KiButtonGroup>,
    { safeAreaInsets: { top: 20, bottom: 20, start: 0, end: 0 } },
  );
  const bold = screen.getByRole('togglebutton', { name: 'Bold' });
  await fireEvent(bold, 'longPress', { defaultPrevented: false });
  const preview = screen.getByTestId('kimen-tooltip-preview', { includeHiddenElements: true });
  await fireEvent(preview, 'layout', layout(70, 30));
  expect(styles(preview).opacity).toBe(1);
  expect(state(bold).checked).toBe(false);
  await fireEvent(bold, 'blur');
  expect(screen.queryByTestId('kimen-tooltip-preview', { includeHiddenElements: true })).toBeNull();
});

it('S4 opens and collapses the split menu through TalkBack without invoking Save', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const { renderOverlay } = overlayTests(
    [tokens, tokensMaterial],
    [menu, menuMaterial],
    [menuItem, menuItemMaterial],
  );
  const save = jest.fn();
  const anchorPress = jest.fn();
  await renderOverlay(
    <KiButtonGroup label="Saving" attached>
      <KiButton onClick={save}>Save</KiButton>
      <KiMenu
        anchor={<KiIconButton label="More save options" onClick={anchorPress} />}
        closeLabel="Close menu"
      >
        <KiMenuItem value="copy">Save a copy</KiMenuItem>
      </KiMenu>
    </KiButtonGroup>,
  );
  const trigger = () => screen.getByRole('button', { name: 'More save options' });
  const expand = { nativeEvent: { actionName: 'kimen-expand' } };
  const collapse = { nativeEvent: { actionName: 'kimen-collapse' } };
  expect(trigger().props.accessibilityActions).toEqual([
    { name: 'kimen-expand', label: 'Expand More save options' },
  ]);
  await fireEvent(trigger(), 'accessibilityAction', expand);
  await fireEvent(trigger(), 'accessibilityAction', expand);
  expect(state(trigger()).expanded).toBeUndefined();
  expect(screen.getByRole('menuitem', { name: 'Save a copy' })).toBeOnTheScreen();
  expect(trigger().props.accessibilityActions).toEqual([
    { name: 'kimen-collapse', label: 'Collapse More save options' },
  ]);
  await fireEvent(trigger(), 'accessibilityAction', collapse);
  await fireEvent(trigger(), 'accessibilityAction', collapse);
  expect(state(trigger()).expanded).toBeUndefined();
  expect(screen.queryByRole('menuitem', { name: 'Save a copy' })).toBeNull();
  expect(save).not.toHaveBeenCalled();
  expect(anchorPress).toHaveBeenCalledTimes(2);
});

it.each(['disabled', 'loading'] as const)(
  'S4 keeps the same split trigger and blocks disclosure when it becomes %s',
  async (unavailable) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const { renderOverlay, overlayTheme } = overlayTests(
      [tokens, tokensMaterial],
      [menu, menuMaterial],
      [menuItem, menuItemMaterial],
    );
    const group = (available: boolean) => (
      <KiButtonGroup label="Saving" attached>
        <KiButton>Save</KiButton>
        <KiMenu
          anchor={
            <KiIconButton
              label="More save options"
              disabled={!available && unavailable === 'disabled'}
              loading={!available && unavailable === 'loading'}
            />
          }
        >
          <KiMenuItem value="copy">Save a copy</KiMenuItem>
        </KiMenu>
      </KiButtonGroup>
    );
    const view = await renderOverlay(group(true));
    const findTrigger = () =>
      first(hosts('View').filter(({ props }) => props.accessibilityLabel === 'More save options'));
    const original = findTrigger();
    const node = androidDisclosureNode();
    const [activeAction] = node.actions(original.props);
    expect(activeAction).toBeDefined();
    // Read the ref target bound by the overlay. The public IconButton does not expose a ref prop.
    const hostRef: unknown = original.unstable_fiber?.stateNode;
    expect(hostRef).toBeDefined();
    await fireEvent(original, 'focus');
    const outline = controlPaint(original).outlineColor;
    expect(outline).toBeDefined();
    await view.rerender(overlayTheme(group(false)));
    const trigger = findTrigger();
    expect(trigger.unstable_fiber?.stateNode === hostRef).toBe(true);
    if (unavailable === 'loading') {
      expect(trigger.props.focusable).toBe(true);
      expect(controlPaint(trigger).outlineColor).toBe(outline);
    }
    expect(node.actions(trigger.props)).toEqual([]);
    expect(trigger.props.accessibilityActions).toEqual([]);
    expect(state(trigger).expanded).toBeUndefined();
    if (activeAction) {
      node.perform(activeAction);
      await fireEvent(trigger, 'accessibilityAction', {
        nativeEvent: { actionName: activeAction },
      });
    }
    expect(node.actions(trigger.props)).toEqual([]);
    expect(screen.queryByRole('menuitem', { name: 'Save a copy' })).toBeNull();
    await view.rerender(overlayTheme(group(true)));
    expect(findTrigger().unstable_fiber?.stateNode === hostRef).toBe(true);
    expect(controlPaint(findTrigger()).outlineColor).toBe(outline);
  },
);
