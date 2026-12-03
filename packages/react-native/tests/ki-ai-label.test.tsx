// @native:ki-ai-label
// @spec:089-ki-ai-label
import { KiAiLabel } from '@kimen/react-native/ki-ai-label';
import { tokens as aiLabel } from '@kimen/react-native/theme/onmars/ki-ai-label';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as materialAiLabel } from '@kimen/react-native/theme/material3/ki-ai-label';
import { tokens as materialPopover } from '@kimen/react-native/theme/material3/ki-popover';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Platform } from 'react-native';
import {
  action,
  first,
  hosts,
  layout,
  measureFrames,
  modal,
  overlayTests,
  styles,
} from './overlay-support.js';

const { renderOverlay, overlayTheme } = overlayTests(
  [aiLabel, materialAiLabel],
  [popover, materialPopover],
);
const trigger = () => action('AI-generated: about this content');
const surface = () => first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));

it('S1 S7 S9 S10 S14 exposes static text and paints the scaled mark in reading order', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderOverlay(<KiAiLabel explanation=" " />, {
    tokens: { 'ki-ai-label-bg': '#112233' },
  });
  expect(screen.getByText('AI')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
  const mark = first(hosts('View').filter((node) => styles(node).backgroundColor === '#112233'));
  expect(styles(mark)).toMatchObject({ direction: 'rtl', flexDirection: 'row' });
});

it('S2 S3 S4 S5 S6 S11 S12 S13 opens named provenance and restores original content through one host request', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const revert = jest.fn();
  const component = (
    <KiAiLabel
      explanation="  Used the supplied notes  "
      model="Model A"
      generatedAt="Yesterday"
      revertible
      onKiRevert={revert}
    />
  );
  measureFrames([40, 100, 44, 44], [0, 0, 320, 600]);
  const view = await renderOverlay(component);
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: false });
  expect(styles(trigger())).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent(trigger(), 'accessibilityTap');
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: true });
  await fireEvent(surface(), 'layout', layout(210, 156));
  expect(screen.getByText('Used the supplied notes')).toBeOnTheScreen();
  expect(screen.getByText('Model: Model A')).toBeOnTheScreen();
  expect(screen.getByText('Generated Yesterday')).toBeOnTheScreen();
  const dismiss = modal().props.onDismiss as () => void;
  await fireEvent(action('Revert to my text'), 'accessibilityTap');
  await act(dismiss);
  expect(revert).toHaveBeenCalledTimes(1);
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: false });
  await view.rerender(overlayTheme(<KiAiLabel explanation="" />));
  expect(screen.queryByRole('button')).toBeNull();
});

it('S16 keeps the pressed layer with reduced motion', async () => {
  await renderOverlay(<KiAiLabel explanation="Notes" />);
  await fireEvent(trigger(), 'pressIn');
  const layer = first(
    hosts('View').filter(
      ({ props }) => props.pointerEvents === 'none' && styles({ props }).borderWidth !== undefined,
    ),
  );
  expect(styles(layer)).toMatchObject({ backgroundColor: '#0000000d', borderColor: '#9a3715' });
  const mark = first(hosts('View').filter((node) => styles(node).backgroundColor === '#ffebe5'));
  expect(styles(mark).transform).toBeUndefined();
});

it('S6 preserves an authored name and uses its fallback when the mark has no readable text', async () => {
  const view = await renderOverlay(
    <KiAiLabel explanation="Notes" label="AI" triggerLabel="Provenance" />,
  );
  expect(action('Provenance')).toBeOnTheScreen();
  await view.rerender(overlayTheme(<KiAiLabel explanation="Notes" label="AI" triggerLabel="" />));
  expect(action('AI')).toBeOnTheScreen();
  await view.rerender(overlayTheme(<KiAiLabel explanation="Notes" label="" triggerLabel="" />));
  expect(trigger()).toBeOnTheScreen();
});
