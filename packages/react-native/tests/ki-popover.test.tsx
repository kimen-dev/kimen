// @native:ki-popover
// @spec:080-ki-popover
import type { ReactNode } from 'react';
import { AuthoredField } from './authored-form-support.js';
import { KiForm } from '@kimen/react-native/ki-form';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { I18nManager, Platform, Pressable, Text, TextInput } from 'react-native';
import type { AccessibilityActionEvent, GestureResponderEvent } from 'react-native';

import { KiPopover } from '@kimen/react-native/ki-popover';
import type { KiPopoverProps } from '@kimen/react-native/ki-popover';
import { androidDisclosureNode } from './android-disclosure-node.js';
import {
  action,
  first,
  hosts,
  layout,
  measureFrames,
  measurePanel,
  modal,
  modalContainer,
  overlayTests,
  scrim,
  spoken,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = overlayTests('ki-popover');

const label = 'Incident filters';
const trigger = (onPress?: () => void) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Filters">
    <Text>Filters</Text>
  </Pressable>
);
const box = () => first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));
const popover = (props: KiPopoverProps = {}) => (
  <KiPopover for={trigger()} label={label} {...props}>
    <TextInput accessibilityLabel="Search" />
  </KiPopover>
);

it('S1 S2 S6 composes trigger activation and closes once from the outside', async () => {
  const activate = jest.fn();
  const open = jest.fn();
  const close = jest.fn();
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(popover({ for: trigger(activate), onKiOpen: open, onKiClose: close }));
  await fireEvent.press(action('Filters'));
  expect(activate).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledTimes(1);
  expect(action('Filters').props.accessibilityState).toMatchObject({ expanded: true });
  expect(modalContainer().props.accessibilityLabel).toBe(label);
  await fireEvent(box(), 'layout', layout(110, 80));
  expect(screen.getByLabelText('Search')).toBeOnTheScreen();
  measurePanel(50, 50, 200, 300);
  const complete = modal().props.onDismiss as () => void;
  await fireEvent.press(scrim(), { nativeEvent: { locationX: 25, locationY: 110 } });
  expect(close).not.toHaveBeenCalled();
  await act(complete);
  expect(close).toHaveBeenCalledTimes(1);
  expect(action('Filters').props.accessibilityState).toMatchObject({ expanded: false });
});

it('S1 S6 clears an authored Android aria-expanded alias on the same anchor', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const render = (disabled: boolean) => (
    <KiPopover
      for={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filters"
          aria-expanded={false}
          disabled={disabled}
        />
      }
    >
      Filters
    </KiPopover>
  );
  const view = await renderOverlay(render(false));
  const anchor = action('Filters');
  const node = androidDisclosureNode();
  const enabled = node.actions(anchor.props);

  await view.rerender(overlayTheme(render(true)));
  expect(action('Filters') === anchor).toBe(true);
  expect(node.actions(anchor.props)).toEqual([]);
  expect(anchor.props.accessibilityState).toMatchObject({ expanded: undefined });
  expect(enabled).toEqual(['kimen-expand']);
});

it('S1 S6 follows authored Android aliases on the same host through availability changes', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const render = (unavailable: boolean) =>
    popover({
      for: (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit"
          aria-label="Filters"
          aria-disabled={unavailable}
          accessibilityState={{ disabled: !unavailable }}
        />
      ),
    });
  const view = await renderOverlay(render(false));
  const anchor = action('Filters');
  const node = androidDisclosureNode();
  expect(anchor.props.accessibilityActions).toEqual([
    { name: 'kimen-expand', label: 'Expand Filters' },
  ]);

  await view.rerender(overlayTheme(render(true)));
  expect(action('Filters')).toBe(anchor);
  expect(anchor).toBeDisabled();
  expect(node.actions(anchor.props)).toEqual([]);
  await fireEvent(anchor, 'accessibilityAction', { nativeEvent: { actionName: 'kimen-expand' } });
  expect(hosts('Modal')).toHaveLength(0);

  await view.rerender(overlayTheme(render(false)));
  expect(action('Filters')).toBe(anchor);
  expect(anchor).toBeEnabled();
  expect(node.actions(anchor.props)).toEqual(['kimen-expand']);
});

it('S1 S2 S6 runs authored Android presses for disclosure and honors cancellation', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const open = jest.fn();
  const calls: string[] = [];
  let veto = true;
  const click = jest.fn((event: GestureResponderEvent) => {
    calls.push('press');
    if (veto) event.preventDefault();
  });
  const { rerender } = await renderOverlay(
    popover({
      for: <Pressable accessibilityRole="button" accessibilityLabel="Filters" onPress={click} />,
      onKiOpen: open,
    }),
  );
  const anchor = action('Filters');
  const expand = { nativeEvent: { actionName: 'kimen-expand' } };
  await fireEvent(anchor, 'accessibilityAction', expand);
  expect(click).toHaveBeenCalledTimes(1);
  expect(click.mock.calls[0]?.[0].isDefaultPrevented()).toBe(true);
  expect(open).not.toHaveBeenCalled();
  expect(hosts('Modal')).toHaveLength(0);

  veto = false;
  await fireEvent(anchor, 'accessibilityAction', expand);
  expect(open).toHaveBeenCalledTimes(1);
  expect(click).toHaveBeenCalledTimes(2);
  expect(click.mock.calls[1]?.[0].nativeEvent.touches).toEqual([]);

  const collapse = { nativeEvent: { actionName: 'kimen-collapse' } };
  await fireEvent(anchor, 'accessibilityAction', collapse);
  expect(click).toHaveBeenCalledTimes(3);
  expect(anchor.props.accessibilityActions).toEqual([
    { name: 'kimen-expand', label: 'Expand Filters' },
  ]);

  const event = {
    nativeEvent: {},
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
  };
  veto = true;
  await fireEvent.press(anchor, event);
  expect(click).toHaveBeenCalledTimes(4);
  expect(open).toHaveBeenCalledTimes(1);
  expect(calls).toEqual(['press', 'press', 'press', 'press']);

  await rerender(
    overlayTheme(
      popover({
        for: (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filters"
            disabled
            onPress={click}
          />
        ),
        onKiOpen: open,
      }),
    ),
  );
  await fireEvent(anchor, 'accessibilityAction', expand);
  expect(click).toHaveBeenCalledTimes(4);

  const tap = jest.fn();
  await rerender(
    overlayTheme(
      popover({
        for: (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Filters"
            onAccessibilityTap={tap}
          />
        ),
        onKiOpen: open,
      }),
    ),
  );
  await fireEvent(anchor, 'accessibilityAction', expand);
  expect(open).toHaveBeenCalledTimes(2);
  expect(tap).not.toHaveBeenCalled();
});

it('S1 S6 exposes Android disclosure on a render-prop anchor through availability changes', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const activate = jest.fn();
  const options = { disclosureLabels: { expand: 'Abrir {name}', collapse: 'Cerrar {name}' } };
  const render = (disabled: boolean) =>
    popover({
      for: (
        <Pressable accessibilityRole="button" disabled={disabled} onPress={activate}>
          {() => <Text>Filters</Text>}
        </Pressable>
      ),
    });
  const view = await renderOverlay(render(false), options);
  const anchor = action('Filters');
  const expand = { nativeEvent: { actionName: 'kimen-expand' } };
  expect(anchor.props.accessibilityActions).toEqual([
    { name: 'kimen-expand', label: 'Abrir Filters' },
  ]);
  await view.rerender(overlayTheme(render(true), options));
  expect(action('Filters')).toBe(anchor);
  expect(anchor.props.accessibilityActions).toEqual([]);
  await fireEvent(anchor, 'accessibilityAction', expand);
  expect(activate).not.toHaveBeenCalled();
  await view.rerender(overlayTheme(render(false), options));
  expect(action('Filters')).toBe(anchor);
  await fireEvent(anchor, 'accessibilityAction', expand);
  expect(modalContainer().props.accessibilityLabel).toBe(label);
  expect(activate).toHaveBeenCalledTimes(1);
  expect(anchor.props.accessibilityActions).toEqual([
    { name: 'kimen-collapse', label: 'Cerrar Filters' },
  ]);
});

it('S1 S2 applies repeated Android Expand requests made before the next render', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderOverlay(popover());
  const handler = action('Filters').props.onAccessibilityAction as (
    event: AccessibilityActionEvent,
  ) => void;
  const event = { nativeEvent: { actionName: 'kimen-expand' } } as AccessibilityActionEvent;
  await act(() => {
    handler(event);
    handler(event);
  });
  expect(action('Filters').props.accessibilityActions).toEqual([
    { name: 'kimen-collapse', label: 'Collapse Filters' },
  ]);
  expect(modalContainer().props.accessibilityLabel).toBe(label);
});

it('S2 emits a completion for each iOS dismissal across a rapid reopen', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const close = jest.fn();
  await renderOverlay(popover({ onKiClose: close }));
  await fireEvent.press(action('Filters'));
  const firstDismissal = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  await fireEvent.press(action('Filters'));
  expect(action('Filters').props.accessibilityState).toMatchObject({ expanded: true });
  const secondDismissal = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(close).not.toHaveBeenCalled();
  await act(firstDismissal);
  expect(close).toHaveBeenCalledTimes(1);
  await act(secondDismissal);
  expect(close).toHaveBeenCalledTimes(2);
  expect(action('Filters').props.accessibilityState).toMatchObject({ expanded: false });
});

it('S2 only calls the public close callback when a host spreads overlay props', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const hostProps = { onClosed: jest.fn(), onKiClose: jest.fn() };
  await renderOverlay(<KiPopover for={trigger()} {...hostProps} />);
  await fireEvent.press(action('Filters'));
  const complete = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(hostProps.onKiClose).not.toHaveBeenCalled();
  await act(complete);
  expect(hostProps.onKiClose).toHaveBeenCalledTimes(1);
  expect(hostProps.onClosed).not.toHaveBeenCalled();
});

it('S3 S4 S11 exposes focus entry on presentation and closes from native escape', async () => {
  const close = jest.fn();
  const open = jest.fn();
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  const view = await renderOverlay(popover({ onKiOpen: open, onKiClose: close }));
  await view.rerender(overlayTheme(popover({ open: true, onKiOpen: open, onKiClose: close })));
  expect(open).toHaveBeenCalledTimes(1);
  expect(action('Filters').props.accessibilityState).toMatchObject({ expanded: true });
  await fireEvent(box(), 'layout', layout(110, 80));
  expect(action('Close')).toBeEnabled();
  await fireEvent(modal(), 'show');
  const complete = modal().props.onDismiss as () => void;
  await fireEvent(modal(), 'requestClose');
  await act(complete);
  expect(close).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText('Search')).toBeNull();
});

it('S7 S13 announces a textual toggletip and leaves its content out of focus traversal', async () => {
  const announce = spoken();
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(
    <KiPopover for={trigger()} kind="toggletip">
      Logs are kept for 30 days.
    </KiPopover>,
  );
  await fireEvent.press(action('Filters'));
  await fireEvent(
    screen.getByTestId('kimen-inline-overlay-viewport', { includeHiddenElements: true }),
    'layout',
    layout(320, 600),
  );
  await fireEvent(box(), 'layout', layout(110, 30));
  expect(announce).toHaveBeenCalledWith('Logs are kept for 30 days.');
  expect(screen.getByLabelText('Logs are kept for 30 days.').props.focusable).toBe(false);
  expect(hosts('Modal')).toHaveLength(0);
  await fireEvent.press(action('Filters'));
  expect(screen.queryByText('Logs are kept for 30 days.')).toBeNull();
});

it('S8 S9 S10 measures an inset window, flips placement and applies the direction and theme', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  measureFrames([180, 376, 40, 20], [10, 20, 220, 380]);
  await renderOverlay(popover({ open: true, arrow: false }), {
    tokens: { 'ki-popover-bg': '#112233' },
    density: 'touch',
  });
  await fireEvent(box(), 'layout', layout(100, 54));
  expect(styles(box())).toMatchObject({
    direction: 'rtl',
    backgroundColor: '#112233',
    opacity: 1,
    start: 10,
  });
  expect(Number(styles(box()).top)).toBeLessThan(356);
  expect(Number(styles(box()).borderWidth)).toBeGreaterThan(0);
});

it('S4 provides a named iOS action and routes it through the same close path', async () => {
  const close = jest.fn();
  const focus = jest.fn();
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(
    popover({ open: true, closeLabel: 'Close filters', initialFocus: focus, onKiClose: close }),
  );
  await fireEvent(modal(), 'show');
  expect(focus).not.toHaveBeenCalled();
  await fireEvent(box(), 'layout', layout(110, 80));
  expect(focus).toHaveBeenCalledTimes(1);
  const complete = modal().props.onDismiss as () => void;
  await fireEvent.press(action('Close filters'));
  await act(complete);
  expect(close).toHaveBeenCalledTimes(1);
  expect(action('Filters').props.accessibilityState).toMatchObject({ expanded: false });
});

it('S3 puts input focus on the first enabled authored field when the anchored panel is ready', async () => {
  const focus = jest
    .spyOn((TextInput as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(popover());
  await fireEvent.press(action('Filters'));
  await fireEvent(box(), 'layout', layout(110, 80));
  await fireEvent(modal(), 'show');
  expect(
    focus.mock.instances.filter(
      (target) =>
        (target as unknown as { props: { accessibilityLabel?: string } }).props
          .accessibilityLabel === 'Search',
    ),
  ).toHaveLength(1);
});

it('S5 S6 keeps the named dialog and the surrounding actions traversable through a host portal', async () => {
  const portal = jest.fn((content: ReactNode) => content);
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(
    <>
      {popover({ open: true, portal })}
      {trigger(jest.fn())}
    </>,
  );
  await fireEvent(box(), 'layout', layout(110, 80));
  expect(portal).toHaveBeenCalled();
  expect(hosts('Modal')).toHaveLength(0);
  expect(hosts('View').some(({ props }) => props.accessibilityViewIsModal)).toBe(false);
  expect(action('Close')).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: 'Filters' })).toHaveLength(2);
});

it('S5 S6 carries its originating theme into a separate host without a provider', async () => {
  const portal = jest.fn<(content: ReactNode) => null>(() => null);
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(popover({ open: true, portal }), {
    tokens: { 'ki-popover-bg': '#112233' },
  });
  const content = portal.mock.lastCall?.[0];
  expect(content).toBeDefined();
  const host = await render(<>{content}</>);
  expect(styles(box()).backgroundColor).toBe('#112233');
  expect(host.getByLabelText(label, { includeHiddenElements: true })).toBeOnTheScreen();
  expect(
    host.getByRole('button', { name: 'Close', includeHiddenElements: true }),
  ).toBeOnTheScreen();
});

it('S12 submits only the named search field in an open popover', async () => {
  const onKiSubmit = jest.fn();
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  const { renderOverlay } = overlayTests('ki-popover', 'ki-form');
  await renderOverlay(
    <KiPopover for={trigger()} label={label}>
      <KiForm onKiSubmit={onKiSubmit}>
        <AuthoredField name="search" value="incident" />
      </KiForm>
    </KiPopover>,
  );
  await fireEvent.press(action('Filters'));
  await fireEvent(box(), 'layout', layout(110, 80));
  await fireEvent(screen.getByLabelText('search'), 'submitEditing');
  expect(onKiSubmit.mock.calls).toEqual([[{ values: { search: 'incident' } }]]);
});
