// @native:ki-ai-label
// @spec:089-ki-ai-label
import { AuthoredField, renderPassiveForm } from './authored-form-support.js';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiAiLabel } from '@kimen/react-native/ki-ai-label';
import { tokens as aiLabel } from '@kimen/react-native/theme/onmars/ki-ai-label';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Platform } from 'react-native';
import { formContrast } from '../src/form-contrast.js';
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

const { renderOverlay, overlayTheme } = overlayTests('ki-ai-label', 'ki-popover', 'ki-input');
const trigger = () => action('AI-generated: about this content');
const surface = () => first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));

it('S1 S7 S9 S10 S14 exposes static text and paints the scaled mark in reading order', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderOverlay(<KiAiLabel explanation=" " />, {
    tokens: { 'ki-ai-label-bg': '#112233' },
  });
  expect(screen.getByText('AI')).toHaveStyle({ fontSize: 12, lineHeight: 16, fontWeight: 700 });
  expect(screen.queryByRole('button')).toBeNull();
  const mark = first(hosts('View').filter((node) => styles(node).backgroundColor === '#112233'));
  const size = aiLabel.select({});
  expect(styles(mark)).toMatchObject({
    direction: 'rtl',
    flexDirection: 'row',
    minHeight: size['ki-ai-label-sm-height'],
    borderRadius: size['ki-ai-label-radius'],
  });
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
  const view = await renderOverlay(component, {
    theme: (settings) => selectNativeTheme({ ...settings, increasedContrast: true }),
  });
  const plate = aiLabel.select({ increasedContrast: true })['ki-ai-label-bg'];
  const background = selectNativeTheme({ increasedContrast: true }).tokens['ki-surface-base'];
  const mark = first(hosts('View').filter((node) => styles(node).backgroundColor === plate));
  expect(mark).toBeOnTheScreen();
  expect(
    formContrast(String(styles(screen.getByText('AI')).color), String(plate), background),
  ).toBeGreaterThanOrEqual(4.5);
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: false });
  expect(styles(trigger())).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent(trigger(), 'accessibilityTap');
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: true });
  await fireEvent(surface(), 'layout', layout(210, 156));
  expect(styles(surface()).opacity).toBe(1);
  expect(Number(styles(surface()).borderWidth)).toBeGreaterThan(0);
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

it.each([false, true])('S16 paints the pressed layer with motion allowed = %s', async (motion) => {
  await renderOverlay(<KiAiLabel explanation="Notes" />, { motion });
  await fireEvent(trigger(), 'pressIn');
  const layer = first(
    hosts('View').filter(
      ({ props }) => props.pointerEvents === 'none' && styles({ props }).borderWidth !== undefined,
    ),
  );
  expect(styles(layer)).toMatchObject({ backgroundColor: '#0000000d', borderColor: '#9a3715' });
  const mark = first(hosts('View').filter((node) => styles(node).backgroundColor === '#ffebe5'));
  expect(styles(mark).transform).toEqual(
    motion ? aiLabel.select({})['ki-ai-label-active-transform'] : undefined,
  );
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

it('S6 derives a localized name from its mark when triggerLabel is omitted', async () => {
  const view = await renderOverlay(<KiAiLabel explanation="Notes" label="IA" />);
  expect(action('IA').props.accessibilityLabel).toBeUndefined();
  await view.rerender(
    overlayTheme(<KiAiLabel explanation="Notes" label="IA" triggerLabel="Provenance" />),
  );
  expect(action('Provenance')).toBeOnTheScreen();
  await view.rerender(overlayTheme(<KiAiLabel explanation="Notes" />));
  expect(trigger()).toBeOnTheScreen();
});

it('S7 exposes the host provenance and help as a hint without changing the field name', async () => {
  const view = await renderOverlay(
    <KiInput label="Subject" helpText="Use a short summary. Suggested by AI" end={<KiAiLabel />} />,
  );
  const field = screen.getByLabelText('Subject');
  await fireEvent(field, 'focus');
  expect(field.props.accessibilityHint).toEqual(expect.stringContaining('Suggested by AI'));
  expect(field.props.accessibilityHint).toEqual(expect.stringContaining('Use a short summary.'));
  expect(field.props.accessibilityLabel).toBe('Subject');
  await view.rerender(overlayTheme(<KiInput label="Subject" helpText="Use a short summary." />));
  expect(screen.getByLabelText('Subject')).toHaveProp('accessibilityHint', 'Use a short summary.');
});

it('S15 shows the disclosure hover layer without opening the explanation', async () => {
  await renderOverlay(<KiAiLabel explanation="Machine assistance" />, {
    tokens: { 'ki-ai-label-hover-overlay': '#223344' },
  });
  await fireEvent(trigger(), 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(
    trigger().queryAll((node) => styles(node).backgroundColor === '#223344').length,
  ).toBeGreaterThan(0);
  expect(trigger().props.accessibilityState).toMatchObject({ expanded: false });
  await fireEvent(trigger(), 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(trigger().queryAll((node) => styles(node).backgroundColor === '#223344')).toHaveLength(0);
});

it('S8 submits a field next to the AI label without adding the label to its form value', async () => {
  const { form, onKiSubmit } = await renderPassiveForm(
    <>
      <AuthoredField name="Subject" value="Incident summary" />
      <KiAiLabel />
    </>,
    'ki-ai-label',
    'ki-popover',
  );
  expect(screen.getByText('AI')).toBeOnTheScreen();
  expect(await form.getFormData()).toEqual([['Subject', 'Incident summary']]);
  await fireEvent(screen.getByLabelText('Subject'), 'submitEditing');
  expect(onKiSubmit.mock.calls).toEqual([[{ values: { Subject: 'Incident summary' } }]]);
});
