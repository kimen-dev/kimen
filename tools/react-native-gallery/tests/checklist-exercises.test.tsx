// @spec:295-react-native-expo-gallery
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { requireNativeModule } from 'expo';
import type * as ReactNative from 'react-native';
import type { TestInstance } from 'test-renderer';
import { mockScreenReaderTarget } from '../../../packages/react-native/tests/screen-reader-support';
import { themes } from '../generated/registry';
import { Gallery, pages } from '../src/Gallery';
import { copy } from '../src/copy';
import type { ExerciseStep } from '../src/model';
import { layoutOverlay, measureOverlays, scrollTranscript } from './overlay-layout';
import {
  focusTokenColors,
  inspectFocus,
  inspectTouchTargets,
  visible,
} from './rendered-invariants';

jest.mock('expo', () => ({ requireNativeModule: jest.fn(), Clipboard: {} }));
jest.mock('react-native', () => {
  const native = jest.requireActual<typeof ReactNative>('react-native');
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(native),
      SafeAreaView: { value: native.View },
    },
  );
});

const theme = themes[0];
if (!theme) throw new Error('The gallery has no theme for checklist verification');
const base = theme.select().tokens;
const focusColors = focusTokenColors([
  base,
  ...theme.groups.map((group) => group.select({ scheme: 'light' })),
]);

function bounds(x: number, y: number) {
  return { nativeEvent: { pageX: x, pageY: y, identifier: 0 } };
}

async function modalFocus(
  example: TestInstance,
  entry: boolean,
  label: string,
  omitTarget: boolean,
) {
  const [modal] = example.queryAll(({ type }) => type === 'Modal');
  if (!modal) throw new Error('Missing native Modal lifecycle');
  const target = mockScreenReaderTarget(omitTarget ? '' : label);
  try {
    expect(target.focus).not.toHaveBeenCalled();
    await fireEvent(modal, 'show');
    if (!entry) {
      const dismiss = modal.props['onDismiss'] as () => void;
      await fireEvent.press(within(example).getByRole('button', { name: 'Close' }));
      await layoutOverlay(example);
      await act(dismiss);
      expect(within(example).queryByRole('dialog')).toBeNull();
    }
    expect(target.focus).toHaveBeenCalledTimes(1);
    expect(target.focus).toHaveBeenCalledWith(target.nativeTag);
  } finally {
    target.restore();
  }
}

async function dialogMotion(example: TestInstance, name: string) {
  const timing = jest.mocked(Animated.timing);
  const scope = within(example);
  const open = () => fireEvent.press(scope.getByRole('button', { name: copy.open }));
  const close = () => fireEvent.press(scope.getByRole('button', { name: 'Close' }));
  const panels = () =>
    example.queryAll(
      ({ props }) => props['role'] === 'dialog' && props['accessibilityLabel'] === name,
    );
  const paint = () => StyleSheet.flatten(panels()[0]?.props['style']);
  timing.mockClear();
  await open();
  expect(paint()?.opacity ?? 1).toBe(1);
  const entering = paint()?.transform;
  expect(entering).toBeDefined();
  expect(timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 1 }));
  await layoutOverlay(example);
  expect(paint()?.opacity ?? 1).toBe(1);
  expect(paint()?.transform).not.toEqual(entering);
  const [modal] = example.queryAll(({ type }) => type === 'Modal');
  if (!modal) throw new Error('Missing native Modal dismissal');
  await fireEvent(modal, 'show');
  const dismiss = modal.props['onDismiss'] as () => void;
  await close();
  await layoutOverlay(example);
  await act(dismiss);
  expect(panels()).toHaveLength(0);

  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  await fireEvent.press(screen.getByRole('checkbox', { name: copy.motion, checked: false }));
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  timing.mockClear();
  await open();
  expect(paint()?.opacity ?? 1).toBe(1);
  expect(paint()?.transform).toBeUndefined();
  const [reducedModal] = example.queryAll(({ type }) => type === 'Modal');
  if (!reducedModal) throw new Error('Missing reduced-motion Modal');
  await fireEvent(reducedModal, 'show');
  await close();
  expect(panels()).toHaveLength(0);
  expect(timing).not.toHaveBeenCalled();
}

type Target = Extract<ExerciseStep, { target: unknown }>['target'];

function matchStep(example: TestInstance, target: Target) {
  const query = within(example);
  return 'role' in target
    ? query.queryAllByRole(target.role, { name: target.name })
    : 'label' in target
      ? query.queryAllByLabelText(target.label)
      : 'displayValue' in target
        ? query.queryAllByDisplayValue(target.displayValue)
        : 'text' in target
          ? query.queryAllByText(target.text, { includeHiddenElements: true }).filter(visible)
          : query.queryAllByTestId(target.testId);
}

function mutateHost(host: TestInstance, step: ExerciseStep, kind: string): () => void {
  // The RNTL host instance holds the committed native props. Substitute a
  // single incorrect output while replaying the same assertion, then restore it.
  const instance = host.unstable_fiber?.stateNode as { props: Record<string, unknown> } | undefined;
  if (!instance) throw new Error('Missing host instance for exercise mutation');
  const original = instance.props;
  const invalid = { ...original };
  switch (kind) {
    case 'hide':
      invalid['style'] = [original['style'], { display: 'none' }];
      break;
    case 'state':
      if (step.op !== 'state') throw new Error('Invalid state mutation');
      invalid['accessibilityState'] = {
        ...(original['accessibilityState'] as object),
        [Object.keys(step.value)[0] ?? 'checked']: null,
      };
      break;
    case 'prop':
      if (step.op !== 'prop') throw new Error('Invalid prop mutation');
      invalid[step.key] = step.value == null ? true : null;
      break;
    case 'style':
      if (step.op !== 'style') throw new Error('Invalid style mutation');
      invalid['style'] = [original['style'], { [step.key]: null }];
      break;
    case 'activatePassive':
      invalid['focusable'] = true;
      break;
    case 'disableFocus':
      invalid['onFocus'] = () => undefined;
      break;
    case 'shrink':
      invalid['style'] = [original['style'], { width: 1, maxWidth: 1, minWidth: 1 }];
      invalid['hitSlop'] = 0;
      break;
    default:
      throw new Error(`Unsupported host mutation ${kind}`);
  }
  instance.props = invalid;
  return () => {
    instance.props = original;
  };
}

async function runStep(
  example: TestInstance,
  step: ExerciseStep,
  scrollToEnd?: jest.SpiedFunction<typeof FlatList.prototype.scrollToEnd>,
  mutation?: string,
) {
  if (step.op === 'modalEntry' || step.op === 'modalReturn') {
    await modalFocus(example, step.op === 'modalEntry', step.value, mutation === 'omitModalTarget');
    return;
  }
  if (step.op === 'dialogMotion' && 'name' in step.target) {
    await dialogMotion(example, step.target.name);
    return;
  }
  if (step.op === 'announcement') {
    const regular = jest.mocked(AccessibilityInfo.announceForAccessibility).mock.calls;
    const queued = jest.mocked(AccessibilityInfo.announceForAccessibilityWithOptions).mock.calls;
    expect([...regular, ...queued].map(([message]) => message)).toContain(step.value);
    return;
  }
  if (step.op === 'compactLargeText') {
    await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
    await fireEvent.press(screen.getByRole('radio', { name: 'compact' }));
    if (mutation !== 'skipTextScale')
      await fireEvent.press(screen.getByRole('checkbox', { name: copy.largeText }));
    await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
    return;
  }
  if (step.op === 'scrollBack' || step.op === 'scrollEnd') {
    await scrollTranscript(example, step.op === 'scrollEnd');
    if (step.op === 'scrollBack') scrollToEnd?.mockClear();
    return;
  }
  if (step.op === 'scrollRequest') {
    expect(scrollToEnd).toHaveBeenLastCalledWith({ animated: step.animated });
    return;
  }
  if (step.op === 'scrimInside' || step.op === 'scrimOutside') {
    const scrim = within(example).getByTestId('kimen-overlay-scrim', {
      includeHiddenElements: true,
    });
    const panel = View as unknown as {
      prototype: {
        measureLayout: (
          relative: unknown,
          measure: (x: number, y: number, w: number, h: number) => void,
        ) => void;
      };
    };
    jest.spyOn(panel.prototype, 'measureLayout').mockImplementation((_relative, measure) => {
      measure(50, 50, 200, 300);
    });
    await fireEvent.press(scrim, {
      nativeEvent: { locationX: step.op === 'scrimInside' ? 51 : 25, locationY: 110 },
    });
    await layoutOverlay(example);
    return;
  }
  if (!('target' in step)) throw new Error(`Invalid step ${JSON.stringify(step)}`);
  const target = step.target;
  const matches = matchStep(example, target);
  if (step.op === 'absent') {
    if (matches.length) throw new Error(`Still rendered: ${JSON.stringify(target)}`);
    return;
  }
  const host = matches['index' in target ? (target.index ?? 0) : 0];
  if (!host) throw new Error(`No rendered target for ${JSON.stringify(step)}`);
  switch (step.op) {
    case 'press':
      await fireEvent.press(host);
      break;
    case 'pressAndRequestFocus': {
      const focus = mockScreenReaderTarget(
        mutation === 'omitFieldTarget' ? '' : step.value,
        TextInput.prototype,
      );
      try {
        await fireEvent.press(host);
        await layoutOverlay(example);
        expect(focus.focus.mock.calls).toEqual([[focus.nativeTag]]);
      } finally {
        focus.restore();
      }
      return;
    }
    case 'swipe':
      await fireEvent(host, 'touchStart', bounds(0, 0));
      await fireEvent(host, 'touchEnd', bounds(step.x, step.y));
      break;
    case 'longPress':
      await fireEvent(host, 'longPress', { nativeEvent: {}, defaultPrevented: false });
      break;
    case 'type':
      await fireEvent.changeText(host, step.value);
      break;
    case 'accessibility':
      await fireEvent(host, 'accessibilityAction', { nativeEvent: { actionName: step.value } });
      break;
    case 'event':
      await fireEvent(host, step.value);
      break;
    case 'visible':
      expect(visible(host)).toBe(true);
      return;
    case 'passive':
      expect(visible(host)).toBe(true);
      expect(host.props['focusable']).not.toBe(true);
      expect(host.props['onPress']).toBeUndefined();
      return;
    case 'focus': {
      const violations: string[] = [];
      await inspectFocus([host], focusColors, violations, base['ki-surface-base']);
      expect(violations).toEqual([]);
      return;
    }
    case 'target': {
      const violations: string[] = [];
      inspectTouchTargets([host], violations);
      expect(violations).toEqual([]);
      return;
    }
    case 'buttonBounds': {
      const [ink] = host.queryAll(({ type }) => type === 'Text');
      const paint = ink?.parent?.parent;
      if (!paint) throw new Error('Missing button paint');
      const line = StyleSheet.flatten(ink.props['style']).lineHeight as number;
      const row = StyleSheet.flatten(ink.parent?.props['style']);
      const surface = StyleSheet.flatten(paint.props['style']);
      const target = StyleSheet.flatten(host.props['style']);
      const contentHeight = line + 2 * Number(row.paddingVertical);
      const paintedHeight = Math.max(
        Number(surface.minHeight),
        contentHeight + 2 * Number(surface.borderWidth),
      );
      const hostHeight = Math.max(Number(target.minHeight), paintedHeight);
      expect(line).toBe(step.lineHeight);
      expect(surface.overflow).toBe('visible');
      expect(paint.parent).toBe(host);
      expect(paintedHeight).toBeGreaterThan(line);
      expect(hostHeight).toBeGreaterThanOrEqual(44);
      expect(target.alignItems).toBe('stretch');
      return;
    }
    case 'state':
      expect(host.props['accessibilityState']).toMatchObject(step.value);
      return;
    case 'prop':
      expect(host.props[step.key]).toEqual(step.value);
      return;
    case 'style':
      expect(StyleSheet.flatten(host.props['style'])[step.key]).toEqual(step.value);
      return;
  }
  await layoutOverlay(example);
}

const exercises = pages.flatMap((page) =>
  page.checks.flatMap((check) => {
    const expected = check.states ?? [];
    const defined = check.exercises ?? [];
    if (!expected.length || defined.length !== expected.length) {
      throw new Error(`${page.tag}: ${check.id} does not exercise every linked state`);
    }
    return defined.map((exercise) => ({
      tag: page.tag,
      id: check.id,
      title: page.states.find(({ id }) => id === exercise.state)?.title,
      exercise,
    }));
  }),
);

it.each(exercises)(
  'S4 executes $tag $id from $title',
  async ({ tag, id, title, exercise }) => {
    measureOverlays();
    if (id === '002-ki-button S38')
      jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
    if (tag === 'ki-list' || tag === 'ki-list-item' || id === '083-ki-button-group S4')
      jest.replaceProperty(Platform, 'OS', 'android');
    if (tag === 'ki-alert') jest.replaceProperty(Platform, 'OS', 'ios');
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    jest
      .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
      .mockImplementation(() => undefined);
    jest.mocked(requireNativeModule).mockReturnValue({
      setStringAsync: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
    });
    jest.spyOn(Image, 'resolveAssetSource').mockReturnValue({
      uri: 'http://127.0.0.1:8081/assets/hills.png',
      width: 400,
      height: 300,
      scale: 1,
    });
    const enableReducedMotion = async () => {
      await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
      await fireEvent.press(screen.getByRole('checkbox', { name: copy.motion, checked: false }));
      await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
    };
    const launch = async (reducedMotion: boolean) => {
      const view = await render(<Gallery />);
      await fireEvent.changeText(screen.getByLabelText(copy.search), tag);
      await fireEvent.press(screen.getByRole('button', { name: tag }));
      await fireEvent.press(screen.getByRole('button', { name: copy.checklist }));
      if (!title) throw new Error(`Missing linked state for ${tag} ${id}`);
      await fireEvent.press(screen.getByRole('button', { name: copy.openCheckState(id, title) }));
      if (reducedMotion) await enableReducedMotion();
      return { view, example: screen.getByTestId(`example:${tag}`) };
    };
    const reducedMotion = id !== '115-ki-conversation S17' && id !== '012-ki-dialog S14';
    const { example, view } = await launch(reducedMotion);
    const scrollToEnd =
      tag === 'ki-conversation' ? jest.spyOn(FlatList.prototype, 'scrollToEnd') : undefined;
    await layoutOverlay(example);
    const { kind, step: mutationIndex } = exercise.mutation;
    const shown = new WeakSet<TestInstance>();
    for (const [index, step] of exercise.steps.entries()) {
      try {
        if (tag === 'ki-drawer' || tag === 'ki-confirmation') {
          for (const modal of example.queryAll(({ type }) => type === 'Modal')) {
            if (shown.has(modal)) continue;
            shown.add(modal);
            await fireEvent(modal, 'show');
          }
        }
        if (kind === 'skipDismissal' && index === mutationIndex - 1) {
          const outcome = exercise.steps[mutationIndex];
          if (!outcome) throw new Error('Missing dismissal witness');
          await expect(runStep(example, outcome, scrollToEnd)).rejects.toThrow('Still rendered');
        }
        await runStep(example, step, scrollToEnd);
        if (index !== mutationIndex) continue;
        if (
          kind === 'skipDismissal' ||
          kind === 'omitModalTarget' ||
          kind === 'omitFieldTarget' ||
          kind === 'alwaysReduceMotion' ||
          kind === 'skipTextScale'
        )
          continue;
        if (!('target' in step)) throw new Error('Host mutation has no target');
        const host = matchStep(example, step.target)[
          'index' in step.target ? (step.target.index ?? 0) : 0
        ];
        if (!host) throw new Error('Mutation target was never rendered');
        const restore = mutateHost(host, step, kind);
        try {
          await expect(runStep(example, step, scrollToEnd)).rejects.toThrow();
        } finally {
          restore();
        }
      } catch (error) {
        throw new Error(
          `Step ${index + 1} of ${tag} ${id} (mutation: ${kind}): ${JSON.stringify(step)}`,
          {
            cause: error,
          },
        );
      }
    }
    if (
      kind === 'omitModalTarget' ||
      kind === 'omitFieldTarget' ||
      kind === 'alwaysReduceMotion' ||
      kind === 'skipTextScale'
    ) {
      await view.unmount();
      const mutated = (await launch(reducedMotion || kind === 'alwaysReduceMotion')).example;
      await layoutOverlay(mutated);
      for (const [index, step] of exercise.steps.entries()) {
        if (index === mutationIndex) {
          await expect(runStep(mutated, step, undefined, kind)).rejects.toThrow();
          break;
        }
        await runStep(mutated, step, undefined, kind === 'omitFieldTarget' ? undefined : kind);
      }
    }
  },
  20_000,
);
