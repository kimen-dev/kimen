// @spec:295-react-native-expo-gallery
import type { KiFormSchema } from '@kimen/react-native/ki-form';
import { afterAll, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { requireNativeModule } from 'expo';
import { useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Dimensions,
  I18nManager,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  processColor,
} from 'react-native';
import type * as ReactNative from 'react-native';
import manifest from '../../../packages/react-native/native-components.json';
import { mockScreenReaderTarget } from '../../../packages/react-native/tests/screen-reader-support';
import { components, themes } from '../generated/registry';
import { Example } from '../src/Example';
import { ComponentPage, Gallery, pages } from '../src/Gallery';
import { Presentation } from '../src/Presentation';
import { copy } from '../src/copy';
import type { Fixture, Page } from '../src/model';
import { densities, fixtureNodes, initialAppearance, schemes } from '../src/model';
import { inspectFixtureIdentity } from './fixture-identity';
import { authoredSvgShapes, expectSvgOutput } from './fixture-outcome';
import { inspectFixtureValue, readFields } from './fixture-value';
import { layoutOverlay, measureOverlays } from './overlay-layout';
import {
  checked,
  exposeContent,
  focusTokenColors,
  inspectAuthored,
  inspectConversationActions,
  inspectEdits,
  inspectFocus,
  inspectNamedGlyphs,
  inspectRenderedTree,
  inspectTouchTargets,
  renderedText,
  visible,
} from './rendered-invariants';

jest.mock('expo', () => ({ requireNativeModule: jest.fn() }));

jest.mock('react-native', () => {
  const native = jest.requireActual<typeof ReactNative>('react-native');
  // The Jest renderer has no window insets. Keep the compatibility view as a host
  // View in this environment while exercising Kimen's real overlay components.
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(native),
      SafeAreaView: { value: native.View },
    },
  );
});

const includesTag = (node: Fixture, tag: string): boolean =>
  typeof node !== 'string' &&
  (node.tag === tag ||
    [...node.children, ...Object.values(node.slots).flat()].some((child) =>
      includesTag(child, tag),
    ));

it('S1 has a real example and a native view for every manifest entry', () => {
  const inventory = Object.keys(manifest).sort();
  expect(pages.map(({ tag }) => tag).sort()).toEqual(inventory);
  expect(Object.keys(components).sort()).toEqual(inventory);
  expect(themes.length).toBeGreaterThan(0);
  for (const { tag, examples } of pages) {
    expect(examples.length).toBeGreaterThan(0);
    expect(examples.every((example) => includesTag(example, tag))).toBe(true);
  }
});

function TestPage({ page }: { readonly page: Page }) {
  const [active, setActive] = useState(0);
  return <ComponentPage page={page} active={active} setActive={setActive} />;
}

const appearances = themes.flatMap((theme) => schemes.map((scheme) => ({ theme, scheme })));
const combinations = pages.flatMap((page) =>
  appearances.flatMap(({ theme, scheme }) =>
    densities.map((density) => ({
      tag: page.tag,
      themeId: theme.id,
      theme,
      scheme,
      density,
      page,
    })),
  ),
);

const numberPage = pages.find(({ tag }) => tag === 'ki-number-input');
if (!numberPage) throw new Error('Missing number input gallery');
it.each(
  appearances.flatMap(({ theme, scheme }) =>
    numberPage.examples.map((example, state) => ({ theme, scheme, example, state })),
  ),
)(
  'S1 renders number input state $state without formatToParts ($theme.id $scheme)',
  async ({ theme, scheme, example }) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const descriptor = Object.getOwnPropertyDescriptor(
      Intl.NumberFormat.prototype,
      'formatToParts',
    );
    Object.defineProperty(Intl.NumberFormat.prototype, 'formatToParts', {
      configurable: true,
      value: undefined,
    });
    try {
      await render(
        <Presentation theme={theme} settings={{ ...initialAppearance(theme.id), scheme }}>
          <Example node={example} />
        </Presentation>,
      );
      expect(screen.getAllByRole('adjustable').length).toBeGreaterThan(0);
    } finally {
      if (descriptor)
        Object.defineProperty(Intl.NumberFormat.prototype, 'formatToParts', descriptor);
    }
  },
);

afterAll(() => {
  console.log(`Rendered fixture invariants ${JSON.stringify(checked)}`);
});

it.each(combinations)(
  'S1 renders every $tag state with $themeId $scheme $density without diagnostics',
  async ({ theme, scheme, density, page }) => {
    // Android exposes hardware focus paint in the host tree. iOS Full
    // Keyboard Access additionally paints indicators in the OS layer.
    jest.replaceProperty(Platform, 'OS', 'android');
    measureOverlays();
    const options = { scheme, density };
    const { tokens } = theme.select(options);
    const focusColors = focusTokenColors([
      tokens,
      ...theme.groups.map((group) => group.select(options)),
    ]);
    await render(
      <Presentation theme={theme} settings={{ ...initialAppearance(theme.id), scheme, density }}>
        <View style={{ width: 320 }}>
          <TestPage page={page} />
        </View>
      </Presentation>,
    );
    expect(screen.getByRole('header', { name: page.tag })).toBeVisible();
    const total = page.examples.length;
    const violations: string[] = [];
    for (const [state, fixture] of page.examples.entries()) {
      const example = screen.getByTestId(`example:${page.tag}`);
      await act(async () => {
        await jest.advanceTimersByTimeAsync(500);
      });
      // Schema field editors can suspend on their first mount. A fully
      // rendered schema fixture includes its visible field labels.
      const schema =
        fixture.tag === 'ki-form'
          ? (fixture.props['schema'] as KiFormSchema | undefined)
          : undefined;
      if (schema) {
        for (const [name, field] of Object.entries(schema.properties)) {
          await within(example).findByText(field.title ?? name);
        }
      }
      checked.states += 1;
      const stateViolations: string[] = [];
      if (theme === themes[0] && scheme === 'light' && density === 'default')
        inspectFixtureIdentity(example, fixture, stateViolations);
      const text: string[] = [];
      const fieldReadings: ReturnType<typeof readFields> = [];
      const inspect = async () => {
        text.push(renderedText(example));
        fieldReadings.push(...readFields(example));
        const controls = inspectRenderedTree(
          example,
          fixture,
          tokens['ki-surface-base'],
          stateViolations,
        );
        inspectTouchTargets(controls, stateViolations);
        await inspectFocus(controls, focusColors, stateViolations, tokens['ki-surface-base']);
      };
      if (fixture.props['open'] === true) await layoutOverlay(example);
      await inspect();
      if (fixture.tag === 'ki-conversation-list' && fixture.props['itemsJson'])
        await inspectConversationActions(example, inspect);
      await exposeContent(example, inspect);
      if (fixture.tag === 'ki-tooltip') {
        for (const trigger of fixtureNodes(fixture)) {
          if (trigger.tag !== 'trigger') continue;
          const anchor = within(example).queryByRole('button', {
            name: String(trigger.props['label']),
          });
          if (!anchor) continue;
          await fireEvent(anchor, 'longPress', { nativeEvent: {}, defaultPrevented: false });
          await layoutOverlay(example);
          await inspect();
        }
      }
      if (fixture.tag === 'ki-wizard') {
        for (const label of [
          String(fixture.props['backLabel'] ?? 'Back'),
          String(fixture.props['nextLabel'] ?? 'Next'),
        ]) {
          for (const child of fixture.children) {
            if (typeof child === 'string' || child.tag !== 'ki-wizard-step') continue;
            const action = within(example).queryByRole('button', { name: label, disabled: false });
            if (!action) break;
            await fireEvent.press(action);
            await layoutOverlay(example);
            await inspect();
          }
        }
      }
      if (fixture.tag === 'ki-toaster') {
        for (const child of fixture.children) {
          if (typeof child === 'string' || child.tag !== 'ki-toast') continue;
          const [dismiss] = within(example).queryAllByRole('button', { name: 'Dismiss' });
          if (!dismiss) break;
          await fireEvent.press(dismiss);
          await layoutOverlay(example);
          // Closing commits the queue change before the newly mounted toast can animate in.
          await act(async () => {
            await jest.advanceTimersByTimeAsync(500);
          });
          await inspect();
        }
      }
      inspectNamedGlyphs(example, fixture, stateViolations);
      checked.values += inspectFixtureValue(example, fixture, stateViolations, fieldReadings);
      await inspectEdits(example, fixture, text, stateViolations);
      inspectAuthored(fixture, text, stateViolations);
      for (const violation of new Set(stateViolations)) {
        violations.push(
          `${page.tag} state ${state + 1} (${page.states[state]?.title}): ${violation}`,
        );
      }
      if (fixture.tag === 'ki-spinner') {
        expect(
          within(example).getByRole('progressbar', { name: String(fixture.props['label']) }),
        ).toBeVisible();
        if (fixture.props['showLabel'] === true) {
          expect(within(example).getByText(String(fixture.props['label']))).toBeVisible();
        }
      }
      const shapes = authoredSvgShapes(fixture);
      if (shapes.length > 0) {
        expectSvgOutput(example, shapes);
      }
      if (total === 1) continue;
      const last = state === total - 1;
      expect(screen.getByText(copy.state(state, total))).toBeVisible();
      const next = screen.getByRole('button', { name: copy.next, disabled: last });
      if (!last) await fireEvent.press(next);
    }
    expect(violations).toEqual([]);
  },
  20_000,
);

it('S1 preserves code lines, highlights, indentation and literal markup', async () => {
  await render(<Gallery />);
  await openComponent('ki-code-block');
  expect(screen.getByText('const size = load(3);')).toBeVisible();
  expect(screen.getByLabelText('main.ts, TypeScript').props['accessibilityHint']).toMatch(/: 3$/u);
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  expect(screen.getByLabelText('settings.json, JSON').props['accessibilityValue'].text).toContain(
    '\n  "enabled": true\n',
  );
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  expect(screen.getByText('This is literal <text>.')).toBeVisible();
});

it('S1 keeps the authored combobox selections interactive', async () => {
  await render(<Gallery />);
  await openComponent('ki-combobox');
  expect(screen.queryByText('bug')).toBeVisible();
  expect(screen.queryByText('search')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  expect(screen.getByRole('combobox').props['value']).toBe('Ana Ruiz');
  await fireEvent.changeText(screen.getByRole('combobox'), 'Juan');
  await fireEvent.press(screen.getByRole('option', { name: 'Juan Anton' }));
  expect(screen.getByRole('combobox').props['value']).toBe('Juan Anton');
});

async function openComponent(tag: string) {
  await fireEvent.changeText(screen.getByLabelText(copy.search), tag);
  await fireEvent.press(screen.getByRole('button', { name: tag }));
}

async function openComposer(label: string) {
  const tag = 'ki-prompt-input';
  const page = pages.find((candidate) => candidate.tag === tag);
  const index = page?.examples.findIndex((example) => example.props['label'] === label) ?? -1;
  expect(index).toBeGreaterThanOrEqual(0);
  await render(<Gallery />);
  await openComponent(tag);
  for (let state = 0; state < index; state += 1) {
    await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  }
}

it('S4 accepts the CSV and rejects the PNG in the attachment composer', async () => {
  await openComposer('Draft with attachments');
  expect(screen.getByRole('button', { name: 'Remove incidents-q3.csv' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Remove photo.png' })).toBeNull();
  expect(screen.getByText('photo.png has an unsupported file type.')).toBeVisible();
});

it('S4 inserts and submits a structured file mention in the composer', async () => {
  const label = 'Draft with a file mention';
  await openComposer(label);
  await fireEvent.changeText(screen.getByLabelText(label), 'Compare @r');
  await fireEvent.press(screen.getByRole('option', { name: 'report.csv' }));
  const text = 'Compare @report.csv';
  expect(screen.getByLabelText(label)).toHaveDisplayValue(text);
  await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
  expect(
    screen.getByText(
      copy.submitted({
        text,
        files: [],
        tokens: [{ id: 'report', kind: 'file', label: 'report.csv' }],
      }),
    ),
  ).toBeVisible();
});

it('S4 stops the streaming composer and preserves the next draft', async () => {
  const label = 'Next message';
  await openComposer(label);
  expect(screen.getByText('Writing…')).toBeVisible();
  await fireEvent.changeText(screen.getByLabelText(label), 'Keep this draft');
  await fireEvent.press(screen.getByRole('button', { name: 'Stop generating' }));
  expect(screen.queryByText('Writing…')).toBeNull();
  expect(screen.getByRole('button', { name: 'Send', disabled: false })).toBeVisible();
  expect(screen.getByLabelText(label)).toHaveDisplayValue('Keep this draft');
});

it('S4 moves selection in the floating RTL navigation', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await render(<Gallery />);
  await openComponent('ki-mobile-nav');
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  await fireEvent.press(screen.getByRole('radio', { name: 'onmars' }));
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  const home = () => screen.getByRole('tab', { name: 'Home' });
  const search = () => screen.getByRole('tab', { name: 'Search' });
  const decoration = (name: string) =>
    StyleSheet.flatten(screen.getByText(name).props['style']).textDecorationLine;

  expect(home().props['accessibilityState']).toMatchObject({ selected: true });
  expect(search().props['accessibilityState']).toMatchObject({ selected: false });
  expect(decoration('Home')).toBe('underline');
  await fireEvent.press(search());
  expect(screen.getByText(copy.openedRoute('#search'))).toBeVisible();
  expect(home().props['accessibilityState']).toMatchObject({ selected: false });
  expect(search().props['accessibilityState']).toMatchObject({ selected: true });
  expect(decoration('Home')).toBeUndefined();
  expect(decoration('Search')).toBe('underline');
});

it.each([
  ['ki-dialog', 'Confirm changes'],
  ['ki-drawer', 'Share incident'],
])('S1 opens and closes %s using a touch target of at least 44 dp', async (tag, heading) => {
  await render(<Gallery />);
  await openComponent(tag);
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  await fireEvent.press(screen.getByRole('radio', { name: 'compact' }));
  const opener = () => screen.getByRole('button', { name: copy.open });
  const style = StyleSheet.flatten(opener().props['style']);
  expect(style?.minHeight).toBeGreaterThanOrEqual(44);
  expect(style?.minWidth).toBeGreaterThanOrEqual(44);
  await fireEvent.press(opener());
  expect(screen.getByText(heading)).toBeOnTheScreen();
  await showNativeModal(tag);
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  await act(async () => {
    await jest.runAllTimersAsync();
  });
  expect(screen.queryByText(heading)).toBeNull();
  expect(opener()).toBeVisible();
});

async function showNativeModal(tag: string) {
  const [modal] = screen.getByTestId(`example:${tag}`).queryAll(({ type }) => type === 'Modal');
  if (!modal) throw new Error(`Missing native Modal for ${tag}`);
  await fireEvent(modal, 'show');
}

it('S2 searches the inventory and S1 opens an example page', async () => {
  await render(<Gallery />);
  await fireEvent.changeText(screen.getByLabelText(copy.search), 'icon button');
  expect(screen.queryByRole('button', { name: 'ki-checkbox' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'ki-icon-button' }));
  expect(screen.getByTestId('example:ki-icon-button')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  expect(screen.getByText(/^State 2 of /u)).toBeVisible();
});

it('S2 paints the gallery focus ring on the inventory search', async () => {
  await render(<Gallery />);
  const search = screen.getByLabelText(copy.search);
  const outline = () => StyleSheet.flatten(search.props['style']).outlineWidth;
  expect(outline()).toBeUndefined();
  await fireEvent(search, 'focus');
  expect(outline()).toBeGreaterThan(0);
  await fireEvent(search, 'blur');
  expect(outline()).toBeUndefined();
});

it('S3 updates the example when appearance controls change on its open page', async () => {
  const dimensions = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...dimensions, fontScale: 1 });
  await render(<Gallery />);
  await openComponent('ki-button');
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));

  const choose = async (name: string, previous: string) => {
    await fireEvent.press(screen.getByRole('radio', { name, checked: false }));
    const checked = screen.getByRole('radio', { name, checked: true });
    const unchecked = screen.getByRole('radio', { name: previous, checked: false });
    expect(within(checked).getByText(`◉ ${name}`)).toBeVisible();
    expect(within(unchecked).getByText(`○ ${previous}`)).toBeVisible();
  };
  const toggle = async (name: string) => {
    await fireEvent.press(screen.getByRole('checkbox', { name, checked: false }));
    expect(screen.getByRole('checkbox', { name, checked: true })).toBeVisible();
  };
  const button = () => screen.getByRole('button', { name: 'secondary' });
  const label = () => screen.getByText('secondary');
  const paint = () => {
    const [surface] = button().queryAll(
      (node) => typeof StyleSheet.flatten(node.props['style'])?.borderWidth === 'number',
    );
    if (!surface) throw new Error('Missing button surface');
    return StyleSheet.flatten(surface.props['style']);
  };
  const light = paint().backgroundColor;
  await choose('dark', 'light');
  expect(paint().backgroundColor).not.toBe(light);

  for (const { id } of themes) expect(screen.getByRole('radio', { name: id })).toBeOnTheScreen();
  const currentTheme = themes.find(({ id }) =>
    screen.queryByRole('radio', { name: id, checked: true }),
  );
  const nextTheme = themes.find(({ id }) =>
    screen.queryByRole('radio', { name: id, checked: false }),
  );
  if (!currentTheme || !nextTheme) throw new Error('Expected another registered theme');
  const dark = paint().backgroundColor;
  await choose(nextTheme.id, currentTheme.id);
  expect(paint().backgroundColor).not.toBe(dark);

  const defaultHeight = paint().minHeight;
  await choose('touch', 'default');
  expect(paint().minHeight).toBeGreaterThan(defaultHeight);

  const fontSize = StyleSheet.flatten(label().props['style']).fontSize;
  await toggle(copy.largeText);
  expect(StyleSheet.flatten(label().props['style']).fontSize).toBe(fontSize * 2);

  const defaultContrast = paint().backgroundColor;
  await toggle(copy.contrast);
  expect(paint().backgroundColor).not.toBe(defaultContrast);

  await fireEvent(button(), 'pressIn');
  expect(paint().transform).toEqual([{ scale: expect.any(Number) }]);
  await toggle(copy.motion);
  expect(paint().transform).toBeUndefined();
});

function expectBreadcrumbDirection(example: ReturnType<typeof screen.getByTestId>, rtl: boolean) {
  const separators = example.queryAll((node) => node.type === 'RNSVGPath');
  expect(separators).toHaveLength(2);
  for (const separator of separators) {
    const height = 6 * Math.SQRT2;
    const edge = rtl ? 5 : 1;
    const tip = 6 - edge;
    const coordinates = String(separator.props['d']).slice(1).split(' ').map(Number);
    expect(coordinates).toEqual([edge, 1, tip, height / 2, edge, height - 1]);
    expect(Number(separator.props['strokeWidth'])).toBe(2);
  }
  expect(
    StyleSheet.flatten(within(example).getByTestId('ki-breadcrumb').props['style']).direction,
  ).toBe(rtl ? 'rtl' : 'ltr');
}

it.each([
  ['ios', false],
  ['ios', true],
  ['android', false],
  ['android', true],
] as const)('S3 mirrors the breadcrumb on %s with RTL=%s', async (platform, rtl) => {
  jest.replaceProperty(Platform, 'OS', platform);
  jest.replaceProperty(I18nManager, 'isRTL', rtl);
  await render(<Gallery />);
  await fireEvent.changeText(screen.getByLabelText(copy.search), 'ki-breadcrumb');
  await fireEvent.press(screen.getByRole('button', { name: 'ki-breadcrumb' }));
  const example = screen.getByTestId('example:ki-breadcrumb');
  expectBreadcrumbDirection(example, rtl);
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  expect(screen.getByText(copy.layoutDirection(rtl ? 'rtl' : 'ltr'))).toBeVisible();
});

it('S4 exposes the device checks and S5 keeps completion local to each component', async () => {
  const openChecks = async (tag: string) => {
    await fireEvent.changeText(screen.getByLabelText(copy.search), tag);
    await fireEvent.press(screen.getByRole('button', { name: tag }));
    await fireEvent.press(screen.getByRole('button', { name: copy.checklist }));
  };
  const textCheck = { name: /^200% text/u };
  const showIndex = () => fireEvent.press(screen.getByRole('button', { name: copy.index }));
  await render(<Gallery />);
  await openChecks('ki-button');
  const compact = {
    name: /^002-ki-button S38\. Set Compact density and system text size to 200%/u,
  };
  await fireEvent.press(screen.getByRole('checkbox', { ...compact, checked: false }));
  expect(screen.getByRole('checkbox', { ...compact, checked: true })).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: /^(VoiceOver|TalkBack)/u })).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: /^Hardware keyboard/u })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('checkbox', { ...textCheck, checked: false }));
  await showIndex();
  await openChecks('ki-icon');
  expect(screen.getByRole('checkbox', { ...textCheck, checked: false })).toBeOnTheScreen();
  await showIndex();
  await openChecks('ki-button');
  expect(screen.getByRole('checkbox', { ...textCheck, checked: true })).toBeOnTheScreen();
});

it('S5 returns from the device checklist to the same example state', async () => {
  await render(<Gallery />);
  await openComponent('ki-button');
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  expect(screen.getByRole('button', { name: 'secondary' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: copy.checklist }));
  await fireEvent.press(screen.getByRole('button', { name: copy.examples }));
  expect(screen.getByText(/^State 2 of /u)).toBeVisible();
  expect(screen.getByRole('button', { name: 'secondary' })).toBeVisible();
});

it('S4 lists the drawer handle and scrim gesture outcomes', async () => {
  await render(<Gallery />);
  await openComponent('ki-drawer');
  await fireEvent.press(screen.getByRole('button', { name: copy.checklist }));
  for (const name of [
    '103-ki-drawer S5. Only a deliberate downward handle gesture requests dismissal. A scrim press uses its own responder.',
    '103-ki-drawer S6. Only a deliberate downward handle gesture requests dismissal. A scrim press uses its own responder.',
    '103-ki-drawer S16. Start a press in the drawer and release it on the scrim. The drawer stays open.',
  ]) {
    await fireEvent.press(screen.getByRole('checkbox', { name, checked: false }));
    expect(screen.getByRole('checkbox', { name, checked: true })).toBeVisible();
  }
});

it.each([
  ['ios', 'ki-button', 'primary'],
  ['ios', 'ki-icon-button', 'Add'],
  ['android', 'ki-button', 'primary'],
  ['android', 'ki-icon-button', 'Add'],
] as const)(
  'S4 counts accepted %s %s activations and keeps busy focus for S7, S8 and S11',
  async (platform, tag, name) => {
    jest.replaceProperty(Platform, 'OS', platform);
    await render(<Gallery />);
    await openComponent(tag);
    for (const id of ['S7', 'S8', 'S11']) {
      await fireEvent.press(screen.getByRole('button', { name: copy.checklist }));
      await fireEvent.press(
        screen.getByRole('button', { name: `046-button-loading ${id}. Open Loading` }),
      );
      const action = () => screen.getByRole('button', { name });
      const focus = () =>
        action().queryAll(
          (host) => Number(StyleSheet.flatten(host.props['style'])?.outlineWidth) > 0,
        );
      const opener = action();
      expect(screen.getByText('0 activations')).toBeVisible();
      await fireEvent(opener, 'focus');
      expect(focus()).toHaveLength(1);
      await fireEvent.press(opener);
      expect(action()).toBe(opener);
      expect(action()).toHaveProp('focusable', true);
      expect(focus()).toHaveLength(1);
      expect(action().props['accessibilityState']).toMatchObject({
        busy: true,
        disabled: platform === 'ios',
      });
      await fireEvent(action(), 'click', {
        nativeEvent: {},
        currentTarget: opener,
        target: opener,
      });
      await fireEvent(action(), 'accessibilityTap');
      expect(screen.getByText('1 activation')).toBeVisible();
      await fireEvent.press(screen.getByRole('button', { name: 'Stop loading' }));
      expect(action().props['accessibilityState']).toMatchObject({ busy: false, disabled: false });
      await fireEvent.press(action());
      expect(screen.getByText('2 activations')).toBeVisible();
    }
  },
);

it('S4 links routing checks to both local destinations', async () => {
  await render(<Gallery />);
  await openComponent('ki-button');
  for (const href of ['/start', '#start']) {
    await fireEvent.press(screen.getByRole('button', { name: copy.checklist }));
    await fireEvent.press(screen.getByRole('button', { name: `002-ki-button S22. Open ${href}` }));
    await fireEvent.press(screen.getByRole('link', { name: href }));
    expect(screen.getByText(`Opened ${href}`)).toBeVisible();
  }
});

it('S1 lets a reviewer reveal an authored inactive wizard panel', async () => {
  await render(<Gallery />);
  await openComponent('ki-wizard-step');
  await advanceExamples(1);
  expect(screen.queryByText('Check the workspace settings.')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Show example content' }));
  expect(screen.getByText('Check the workspace settings.')).toBeVisible();
});

it('S1 lets a reviewer inspect the choices in an authored disabled select', async () => {
  measureOverlays();
  await render(<Gallery />);
  await openComponent('ki-select');
  await advanceExamples(3);
  expect(screen.getByRole('combobox', { name: 'Disabled', disabled: true })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Show example content' }));
  await fireEvent.press(screen.getByRole('combobox', { name: 'Disabled', disabled: false }));
  await layoutOverlay(screen.getByTestId('example:ki-select'));
  expect(screen.getByRole('option', { name: 'France' })).toBeVisible();
});

it('S1 audits the time zone select and commits a valid typeahead choice', async () => {
  measureOverlays();
  const fixture = pages.find(({ tag }) => tag === 'ki-time-slot-picker')?.examples[0];
  if (!fixture) throw new Error('Missing time slot picker fixture');
  await render(<Gallery />);
  await openComponent('ki-time-slot-picker');
  const zone = () => screen.getByRole('combobox', { name: 'Time zone' });
  await fireEvent.press(await screen.findByRole('combobox', { name: 'Time zone' }));
  const example = screen.getByTestId('example:ki-time-slot-picker');
  await layoutOverlay(example);
  const violations: string[] = [];
  await inspectEdits(example, fixture, [], violations);
  expect(violations).toEqual([]);
  await fireEvent.changeText(screen.getByPlaceholderText('Time zone'), 'UTC');
  await fireEvent.press(screen.getByRole('option', { name: 'UTC' }));
  expect(zone()).toHaveAccessibilityValue({ text: 'UTC' });
});

it.each([
  ['ki-switch', 'switch', 'Notifications'],
  ['ki-checkbox', 'checkbox', 'Unchecked'],
] as const)('S1 toggles the standalone %s in both directions', async (tag, role, name) => {
  await render(<Gallery />);
  await openComponent(tag);
  await fireEvent.press(screen.getByRole(role, { name, checked: false }));
  await fireEvent.press(screen.getByRole(role, { name, checked: true }));
  expect(screen.getByRole(role, { name, checked: false })).toBeVisible();
});

it.each(appearances)(
  'S1 keeps decorative button glyphs visible in $theme.id $scheme',
  async ({ theme, scheme }) => {
    const page = pages.find(({ tag }) => tag === 'ki-button');
    const fixture = page?.examples.find(({ children }) => children.includes('Start and end'));
    if (!fixture) throw new Error('Missing button slot fixture');
    await render(
      <Presentation theme={theme} settings={{ ...initialAppearance(theme.id), scheme }}>
        <Example node={fixture} />
      </Presentation>,
    );
    const button = screen.getByRole('button', { name: 'Start and end' });
    const textInk = StyleSheet.flatten(screen.getByText('Start and end').props['style']).color;
    const [surface] = button.queryAll(
      (node) => typeof StyleSheet.flatten(node.props['style'])?.borderWidth === 'number',
    );
    const fill = StyleSheet.flatten(surface?.props['style'])?.backgroundColor;
    const glyphs = button.queryAll((node) => String(node.type).startsWith('RNSVGSvg'));
    expect(glyphs).toHaveLength(2);
    for (const glyph of glyphs) {
      expect(glyph.props['color']).toBe(textInk);
      expect(contrast(glyph.props['color'], fill)).toBeGreaterThanOrEqual(3);
    }
  },
);

function luminance(color: ReactNative.ColorValue): number {
  const packed = processColor(color);
  if (typeof packed !== 'number' || packed >>> 24 !== 255)
    throw new Error('Expected opaque button paint');
  const linear = (shift: number) => {
    const channel = ((packed >>> shift) & 255) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(16) + 0.7152 * linear(8) + 0.0722 * linear(0);
}

function contrast(ink: ReactNative.ColorValue, fill: ReactNative.ColorValue): number {
  const light = luminance(ink) + 0.05;
  const dark = luminance(fill) + 0.05;
  return Math.max(light, dark) / Math.min(light, dark);
}

it.each(appearances)(
  'S1 keeps the Add glyph legible within its control in $theme.id $scheme',
  async ({ theme, scheme }) => {
    const page = pages.find(({ tag }) => tag === 'ki-icon-button');
    if (!page) throw new Error('Missing icon button page');
    await render(
      <Presentation theme={theme} settings={{ ...initialAppearance(theme.id), scheme }}>
        <TestPage page={page} />
      </Presentation>,
    );
    const button = screen.getByRole('button', { name: 'Add' });
    const [glyph] = button.queryAll((node) => String(node.type).startsWith('RNSVGSvg'));
    expect(glyph).toBeOnTheScreen();
    const [surface] = button.queryAll(
      (node) => typeof StyleSheet.flatten(node.props['style'])?.borderWidth === 'number',
    );
    const fill = StyleSheet.flatten(surface?.props['style'])?.backgroundColor;
    expect(contrast(glyph?.props['color'], fill)).toBeGreaterThanOrEqual(3);
  },
);

it('S1 gives a projected tooltip anchor a full touch target and preserves its long press', async () => {
  await render(<Gallery />);
  await openComponent('ki-tooltip');
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  await fireEvent.press(screen.getByRole('checkbox', { name: copy.motion }));
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  const anchor = screen.getByRole('button', { name: 'Retention' });
  const style = StyleSheet.flatten(anchor.props['style']);
  expect(style?.minHeight).toBeGreaterThanOrEqual(44);
  expect(style?.minWidth).toBeGreaterThanOrEqual(44);
  await fireEvent(anchor, 'longPress', { defaultPrevented: false });
  expect(screen.getByText('Grace period', { includeHiddenElements: true })).toBeOnTheScreen();
  await fireEvent(anchor, 'pressOut');
  await act(async () => {
    await jest.runAllTimersAsync();
  });
  expect(screen.queryByText('Grace period', { includeHiddenElements: true })).toBeNull();
});

it('S1 a projected popover anchor preserves its press action', async () => {
  await render(<Gallery />);
  await openComponent('ki-popover');
  await fireEvent.press(screen.getByRole('button', { name: 'Filters', expanded: false }));
  expect(
    screen.getByRole('button', { name: 'Filters', expanded: true, includeHiddenElements: true }),
  ).toBeOnTheScreen();
});

it('S1 shows and clears token-backed focus on the projected Filters trigger', async () => {
  await render(<Gallery />);
  await openComponent('ki-popover');
  const filters = () => screen.getByRole('button', { name: 'Filters' });
  const [theme] = themes;
  if (!theme) throw new Error('Missing gallery theme');
  const { tokens } = theme.select({ scheme: 'light' });
  expect(StyleSheet.flatten(filters().props['style']).outlineWidth).toBeUndefined();
  await fireEvent(filters(), 'focus');
  expect(filters()).toHaveStyle({
    outlineWidth: tokens['ki-focus-ring-width'],
    outlineOffset: tokens['ki-focus-ring-offset'],
    outlineColor: tokens['ki-focus-ring-color'],
  });
  await fireEvent(filters(), 'blur');
  expect(StyleSheet.flatten(filters().props['style']).outlineWidth).toBeUndefined();
});

it('S1 clears draft filters and commits the selection when Apply closes the popover', async () => {
  measureOverlays();
  await render(<Gallery />);
  await openComponent('ki-popover');
  const filters = () =>
    screen.getByRole('button', { name: 'Filters', includeHiddenElements: true });
  const checkbox = (name: string, checked: boolean) =>
    screen.getByRole('checkbox', { name, checked, includeHiddenElements: true });
  await fireEvent.press(filters());
  await layoutOverlay(screen.getByTestId('example:ki-popover'));
  expect(checkbox('Open incidents', true)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Clear', includeHiddenElements: true }));
  expect(checkbox('Open incidents', false)).toBeOnTheScreen();
  await fireEvent.press(checkbox('Assigned to me', false));
  await fireEvent.press(screen.getByRole('button', { name: 'Apply', includeHiddenElements: true }));
  expect(filters().props['accessibilityState']).toMatchObject({ expanded: false });
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
  await fireEvent.press(filters());
  await layoutOverlay(screen.getByTestId('example:ki-popover'));
  expect(checkbox('Open incidents', false)).toBeOnTheScreen();
  expect(checkbox('Assigned to me', true)).toBeOnTheScreen();
});

it('S1 starts the authored Actions menu open and keeps radio selection on activation', async () => {
  measureOverlays();
  await render(<Gallery />);
  await openComponent('ki-menu');
  const example = screen.getByTestId('example:ki-menu');
  await layoutOverlay(example);
  expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();

  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  await layoutOverlay(example);
  await advanceExamples(3);
  await fireEvent.press(screen.getByRole('button', { name: 'Account for Ana García' }));
  await layoutOverlay(example);
  const comfortable = () => screen.getByRole('radio', { name: 'Comfortable' });
  const compact = () => screen.getByRole('radio', { name: 'Compact' });
  const reopen = async () => {
    await layoutOverlay(example);
    await fireEvent.press(screen.getByRole('button', { name: 'Account for Ana García' }));
    await layoutOverlay(example);
  };
  expect(comfortable().props['accessibilityState'].checked).toBe(true);
  await fireEvent.press(compact());
  await reopen();
  expect(compact().props['accessibilityState'].checked).toBe(true);
  expect(comfortable().props['accessibilityState'].checked).toBe(false);
  await fireEvent.press(comfortable());
  await reopen();
  expect(comfortable().props['accessibilityState'].checked).toBe(true);
  expect(compact().props['accessibilityState'].checked).toBe(false);
});

it('S1 paints the Rename pencil using the authored SVG stroke', async () => {
  measureOverlays();
  await render(<Gallery />);
  await openComponent('ki-menu');
  await layoutOverlay(screen.getByTestId('example:ki-menu'));
  const rename = screen.getByRole('menuitem', { name: 'Rename', includeHiddenElements: true });
  const [pencil] = rename.queryAll((node) => String(node.type).startsWith('RNSVGPath'));
  expect(pencil).toBeOnTheScreen();
  expect(pencil?.parent).toHaveProp('stroke', { type: 2 }); // currentColor brush
  expect(Number(pencil?.parent?.props['strokeWidth'])).toBe(2);
});

it.each([
  {
    tag: 'ki-input',
    state: 10,
    hostType: 'RNSVGCircle',
    geometry: { cx: '11', cy: '11', r: '7' },
  },
  {
    tag: 'ki-chip',
    state: 7,
    hostType: 'RNSVGRect',
    geometry: { x: '3', y: '5', width: '18', height: '16', rx: '2' },
  },
])('S1 preserves the authored $hostType in $tag', async ({ tag, state, hostType, geometry }) => {
  await render(<Gallery />);
  await openComponent(tag);
  await advanceExamples(state);
  const [shape] = screen
    .getByTestId(`example:${tag}`)
    .queryAll((node) => String(node.type).startsWith(hostType));
  expect(shape).toBeOnTheScreen();
  expect(shape?.props).toMatchObject(geometry);
});

it.each(['Cancel', 'Confirm'])(
  'S1 closes the dialog through its authored %s action',
  async (name) => {
    await render(<Gallery />);
    await openComponent('ki-dialog');
    await fireEvent.press(screen.getByRole('button', { name: copy.open }));
    await showNativeModal('ki-dialog');
    await fireEvent.press(screen.getByRole('button', { name }));
    await act(async () => {
      await jest.runAllTimersAsync();
    });
    expect(screen.queryByText('Confirm changes')).toBeNull();
    expect(screen.getByRole('button', { name: copy.open })).toBeVisible();
  },
);

it.each(['ios', 'android'] as const)(
  'S1 loads the Metro image in both fit modes on %s and refuses data',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const uri = `http://192.0.2.1:8081/assets/assets/hills.png?platform=${platform}`;
    jest
      .spyOn(Image, 'resolveAssetSource')
      .mockReturnValue({ uri, width: 480, height: 270, scale: 1 });
    await render(<Gallery />);
    await openComponent('ki-image');
    for (const [caption, fit] of [
      ['Square crop', 'cover'],
      ['Whole image', 'contain'],
    ] as const) {
      expect(screen.getByText(caption)).toBeVisible();
      const [image] = screen
        .getByTestId('example:ki-image')
        .queryAll((node) => node.props['resizeMode'] === fit);
      if (!image) throw new Error(`The ${caption} fixture did not render its image`);
      expect(image.props['source']).toEqual({ uri });
      await fireEvent(image, 'load', { nativeEvent: { source: { width: 480, height: 270 } } });
      expect(screen.getByLabelText('Low green hills under a pale sky')).toBeVisible();
      await fireEvent.press(screen.getByRole('button', { name: copy.next }));
    }
    expect(screen.getByText('Source refused')).toBeVisible();
    expect(screen.getByLabelText('Image unavailable: Office floor plan')).toBeVisible();
    expect(
      screen.getByTestId('example:ki-image').queryAll((node) => node.props['source']),
    ).toHaveLength(0);
  },
);

it('S1 copies the exact authored text and announces success or the missing source', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const nativeWrite = jest
    .fn<(text: string, options: Record<string, never>) => Promise<boolean>>()
    .mockResolvedValue(true);
  jest.mocked(requireNativeModule).mockReturnValueOnce({ setStringAsync: nativeWrite });
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
  await render(<Gallery />);
  await openComponent('ki-copy-button');
  const next = () => fireEvent.press(screen.getByRole('button', { name: copy.next }));
  await next();
  await next();
  await next();
  expect(screen.getByText('Press the copy action to preview the success glyph.')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Copy token' }));
  expect(requireNativeModule).toHaveBeenCalledWith('ExpoClipboard');
  expect(nativeWrite).toHaveBeenCalledTimes(1);
  expect(nativeWrite).toHaveBeenCalledWith('token', {});
  expect(announce).toHaveBeenLastCalledWith('Copied', { queue: true });

  await next();
  await next();
  expect(screen.getByText('Press Copy code to preview the error glyph.')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Copy code' }));
  expect(announce).toHaveBeenLastCalledWith("Couldn't copy", { queue: true });
  expect(nativeWrite).toHaveBeenCalledTimes(1);
});

it('S1 renders the linked titles from the authored sources list', async () => {
  await render(<Gallery />);
  await openComponent('ki-sources');
  expect(screen.getByRole('button', { name: '2 sources', expanded: true })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Findings' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Study design' })).toBeVisible();
});

it('S1 resolves citation buttons against the authored source roster', async () => {
  await render(<Gallery />);
  await openComponent('ki-citation');
  expect(screen.getByRole('button', { name: 'Source 1: Procedure' })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  await fireEvent.press(screen.getByRole('button', { name: 'Source 2: Sample' }));
  expect(
    screen.getByRole('link', { name: 'Sample', includeHiddenElements: true }),
  ).toBeOnTheScreen();
});

it.each([
  ['onmars', '#5e5953', 13],
  ['material3', '#49454f', 14],
] as const)(
  'S3 doubles the page header, breadcrumb link and description font sizes in %s',
  async (themeId, ink, size) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
    const theme = themes.find(({ id }) => id === themeId);
    const page = pages.find(({ tag }) => tag === 'ki-page-header');
    if (!theme || !page) throw new Error('Expected the page header fixture and theme');
    const settings = initialAppearance(theme.id);
    const view = await render(
      <Presentation theme={theme} settings={settings}>
        <TestPage page={page} />
      </Presentation>,
    );
    const metrics = () =>
      [
        screen.getByRole('header', { name: 'Deployments' }),
        screen.getByText('Every release of Billing API.'),
      ].map((text) => {
        const { fontSize, lineHeight } = StyleSheet.flatten(text.props['style']);
        return [fontSize, lineHeight];
      });
    const link = () => screen.getByText('Projects');
    const linkStyle = () => StyleSheet.flatten(link().props['style']);
    const initialLink = linkStyle();
    expect(screen.getByRole('link', { name: 'Projects' })).toBeOnTheScreen();
    expect(initialLink.color).toBe(ink);
    expect(initialLink.textDecorationLine).toBeUndefined();
    expect(initialLink.fontSize).toBe(size);
    const original = metrics();
    expect(original.flat().every((value) => typeof value === 'number' && value > 0)).toBe(true);
    await view.rerender(
      <Presentation theme={theme} settings={{ ...settings, largeText: true }}>
        <TestPage page={page} />
      </Presentation>,
    );
    expect(metrics()).toEqual(original.map((pair) => pair.map((value) => value * 2)));
    expect(linkStyle().fontSize).toBe(size * 2);
  },
);

it.each(themes)('S3 doubles the search field font size in $id', async (theme) => {
  const settings = initialAppearance(theme.id);
  const node = pages.find(({ tag }) => tag === 'ki-search')?.examples[0];
  const searchGroup = theme.groups.find(({ component }) => component === 'ki-search');
  if (!node || !searchGroup) throw new Error('Expected search fixture and theme group');
  const { tokens, typography } = theme.select(settings);
  const searchTokens = searchGroup.select(settings);
  const barHeight = searchTokens['ki-search-bar-height'];
  if (barHeight === undefined) throw new Error('Expected search bar height');
  const lineBox = searchTokens['ki-search-input-line-height'] ?? typography['body-1'].lineHeight;
  const padding = tokens['ki-layout-spacing-xs'];

  jest.replaceProperty(Platform, 'OS', 'ios');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  const view = await render(
    <Presentation theme={theme} settings={settings}>
      <Example node={node} />
    </Presentation>,
  );
  const metrics = () => {
    const field = screen.getByRole('searchbox', { name: 'Search Kimen' });
    const { fontSize, lineHeight, minHeight } = StyleSheet.flatten(field.props['style']);
    return { fontSize, lineHeight, minHeight };
  };
  const { fontSize, lineHeight, minHeight } = metrics();
  expect(fontSize).toBeGreaterThan(0);
  // UIKit sizes a single-line field's line box itself, so it grows with the text.
  expect(lineHeight).toBeUndefined();
  const minimum = Math.max(tokens['ki-control-size-touch'], barHeight);
  expect(minHeight).toBe(Math.max(minimum, Math.max(lineBox, fontSize) + padding * 2));
  await view.rerender(
    <Presentation theme={theme} settings={{ ...settings, largeText: true }}>
      <Example node={node} />
    </Presentation>,
  );
  expect(metrics()).toEqual({
    fontSize: fontSize * 2,
    lineHeight,
    minHeight: Math.max(minimum, Math.max(lineBox, fontSize) * 2 + padding * 2),
  });
});

it('S1 keeps edits in the composed dialog title after blur', async () => {
  await render(<Gallery />);
  await openComponent('ki-dialog');
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  await fireEvent.press(screen.getByRole('button', { name: copy.open }));
  const title = () => screen.getByLabelText('Title');
  await fireEvent(title(), 'focus');
  await fireEvent.changeText(title(), 'Revised title');
  await fireEvent(title(), 'blur');
  expect(title()).toHaveProp('value', 'Revised title');
});

it('S1 keeps an edit in the initially empty Tickets field and lets it be cleared', async () => {
  // Steps through six whole-gallery examples, like the other full-gallery checks.
  await render(<Gallery />);
  await openComponent('ki-number-input');
  await advanceExamples(6);
  const field = () => screen.getByLabelText('Tickets');
  expect(field()).toHaveDisplayValue('');
  await fireEvent(field(), 'focus');
  await fireEvent.changeText(field(), '12');
  await fireEvent(field(), 'blur');
  expect(field()).toHaveDisplayValue('12');
  await fireEvent(field(), 'focus');
  await fireEvent.changeText(field(), '');
  await fireEvent(field(), 'blur');
  expect(field()).toHaveDisplayValue('');
}, 20_000);

it('S1 preserves the authored Discount percentage before and after editing', async () => {
  await render(<Gallery />);
  await openComponent('ki-number-input');
  await advanceExamples(2);
  const field = () => screen.getByLabelText('Discount');
  expect(field()).toHaveDisplayValue('12.5%');
  await fireEvent(field(), 'focus');
  await fireEvent.changeText(field(), '25');
  await fireEvent(field(), 'blur');
  expect(field()).toHaveDisplayValue('25%');
});

it.each(['2027-03-05T12:00:00Z', '2030-10-19T12:00:00Z'])(
  'S1 keeps Recent relative time stable when launched on %s',
  async (launch) => {
    jest.setSystemTime(new Date(launch));
    await render(<Gallery />);
    await openComponent('ki-relative-time');
    expect(screen.getByText('2 hours ago')).toBeVisible();
  },
);

async function advanceExamples(count: number) {
  for (let index = 0; index < count; index += 1)
    await fireEvent.press(screen.getByRole('button', { name: copy.next }));
}

it('S1 preserves the named, icon-bearing Formatting controls and their authored states', async () => {
  measureOverlays();
  await render(<Gallery />);
  await openComponent('ki-button-group');
  await advanceExamples(3);
  expect(screen.getByRole('toolbar', { name: 'Formatting' })).toBeOnTheScreen();
  const bold = screen.getByRole('togglebutton', { name: 'Bold' });
  const italic = screen.getByRole('togglebutton', { name: 'Italic' });
  const underline = screen.getByRole('button', { name: 'Underline', disabled: true });
  const list = screen.getByRole('button', { name: 'Bulleted list' });
  expect(bold.props['accessibilityState']).toMatchObject({ checked: true });
  expect(italic.props['accessibilityState']).toMatchObject({ checked: false });
  expect(bold.props['accessibilityHint']).toBeUndefined();
  for (const [button, shape] of [
    [bold, { d: 'M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8' }],
    [italic, { x1: '19', x2: '10' }],
    [underline, { d: 'M6 4v6a6 6 0 0 0 12 0V4' }],
    [list, { d: 'M8 5h13' }],
  ] as const) {
    expect(
      button.queryAll((node) =>
        Object.entries(shape).every(([key, value]) => String(node.props[key]) === value),
      )[0],
    ).toBeOnTheScreen();
  }
  await fireEvent(bold, 'focus');
  const example = screen.getByTestId('example:ki-button-group');
  await layoutOverlay(example);
  expect(renderedText(example)).toContain('Bold');
});

it('S1 toggles the pressed states of the authored Formatting controls', async () => {
  await render(<Gallery />);
  await openComponent('ki-button-group');
  await advanceExamples(3);
  const bold = () => screen.getByRole('togglebutton', { name: 'Bold' });
  const italic = () => screen.getByRole('togglebutton', { name: 'Italic' });
  expect(bold().props['accessibilityState']).toMatchObject({ checked: true });
  expect(italic().props['accessibilityState']).toMatchObject({ checked: false });
  await fireEvent.press(bold());
  await fireEvent.press(italic());
  expect(bold().props['accessibilityState']).toMatchObject({ checked: false });
  expect(italic().props['accessibilityState']).toMatchObject({ checked: true });
});

it.each([
  ['ki-details', 1, 'button', 'Workspace settings'],
  ['ki-list', 4, 'switch', 'Email digest'],
  ['ki-segment', 0, 'radio', 'Board'],
] as const)(
  'S1 names the projected %s control from its authored content',
  async (tag, state, role, name) => {
    await render(<Gallery />);
    await openComponent(tag);
    await advanceExamples(state);
    expect(screen.getByRole(role, { name })).toBeVisible();
  },
);

it('S1 follows a page request in the numbered pagination fixture', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), width: 800 });
  await render(<Gallery />);
  await openComponent('ki-pagination');
  expect(screen.getByRole('button', { name: 'Page 5', selected: true })).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByRole('button', { name: 'Page 6', selected: true })).toBeVisible();
});

it('S1 advances the load-more count and disables it in the complete fixture', async () => {
  await render(<Gallery />);
  await openComponent('ki-pagination');
  await advanceExamples(4);
  expect(screen.getByText('Showing 20 of 240 results')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: 'Load more' }));
  expect(screen.getByText('Showing 40 of 240 results')).toBeVisible();
  await advanceExamples(1);
  expect(screen.getByRole('button', { name: 'Load more', disabled: true })).toBeVisible();
});

it('S1 follows authored pagination links within the gallery', async () => {
  await render(<Gallery />);
  await openComponent('ki-pagination');
  await advanceExamples(6);
  expect(screen.getByRole('link', { name: 'Previous' })).toBeVisible();
  expect(screen.getByRole('link', { name: '2', selected: true })).toBeVisible();
  await fireEvent.press(screen.getByRole('link', { name: 'Next' }));
  expect(screen.getByRole('link', { name: '3', selected: true })).toBeVisible();
  expect(screen.getByRole('link', { name: '2', selected: false })).toBeVisible();
});

it('S1 animates the opaque drawer into position and removes it after closing', async () => {
  // Frame timers may be virtual even when the host still supplies a real Date.
  jest.useFakeTimers({ doNotFake: ['Date'] });
  await render(<Gallery />);
  await openComponent('ki-drawer');
  await advanceExamples(2);
  const drawer = () =>
    screen.getByTestId('example:ki-drawer').queryAll((node) => node.props['role'] === 'dialog')[0];
  await fireEvent.press(screen.getByRole('button', { name: copy.open }));
  const paint = () => StyleSheet.flatten(drawer()?.props['style']);
  const entering = paint()?.transform;
  expect(entering).toBeDefined();
  expect(paint()?.opacity ?? 1).toBe(1);
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
  expect(paint()?.opacity ?? 1).toBe(1);
  expect(paint()?.transform).not.toEqual(entering);
  expect(screen.getByText('Edit incident')).toBeVisible();
  const [modal] = screen.getByTestId('example:ki-drawer').queryAll(({ type }) => type === 'Modal');
  if (!modal) throw new Error('Missing native Drawer modal');
  await fireEvent(modal, 'show');
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
  expect(screen.queryByText('Edit incident', { includeHiddenElements: true })).toBeNull();
});

async function showDrawerWithReducedMotion() {
  await render(<Gallery />);
  await openComponent('ki-drawer');
  const appearance = () => screen.getByRole('button', { name: copy.settings });
  await fireEvent.press(appearance());
  await fireEvent.press(screen.getByRole('checkbox', { name: copy.motion, checked: false }));
  await fireEvent.press(appearance());
}

it.each(['Cancel', 'Save'])('S1 the drawer %s action closes the edit fixture', async (name) => {
  await showDrawerWithReducedMotion();
  await advanceExamples(2);
  await fireEvent.press(screen.getByRole('button', { name: copy.open }));
  expect(screen.getByText('Edit incident')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name }));
  expect(screen.queryByText('Edit incident')).toBeNull();
});

it('S4 exposes the initially open non-modal drawer and an unobstructed target at 320 dp', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), width: 320 });
  await showDrawerWithReducedMotion();
  await advanceExamples(1);
  expect(screen.getByText('Non-modal drawer')).toBeVisible();
  const pageAction = screen.getByRole('button', { name: 'Page action', selected: false });
  expect(pageAction).toHaveProp('focusable', true);
  const target = StyleSheet.flatten(pageAction.props['style']);
  expect(target.minWidth).toBeGreaterThanOrEqual(44);
  expect(target.minHeight).toBeGreaterThanOrEqual(44);
  const [dialog] = screen
    .getByTestId('example:ki-drawer')
    .queryAll((node) => node.props['role'] === 'dialog');
  const backdrop = dialog?.parent?.parent?.parent;
  expect(backdrop).toHaveStyle({ position: 'absolute' });
  const drawerArea = backdrop?.parent;
  expect(drawerArea).not.toContainElement(pageAction);
  expect(drawerArea).toHaveStyle({ position: 'relative', overflow: 'hidden' });
  expect(drawerArea?.parent).toBe(pageAction.parent);
  expect(pageAction.parent).toHaveStyle({ flexDirection: 'column' });
  await fireEvent.press(pageAction);
  expect(screen.getByRole('button', { name: 'Page action', selected: true })).toBeVisible();
  expect(screen.getByText('Non-modal drawer')).toBeVisible();
  await fireEvent.press(screen.getByRole('button', { name: copy.checklist }));
  expect(screen.getByRole('checkbox', { name: /^103-ki-drawer S19\./u })).toBeVisible();
});

it('S1 the drawer Email action presents a local demo result', async () => {
  await render(<Gallery />);
  await openComponent('ki-drawer');
  await fireEvent.press(screen.getByRole('button', { name: copy.open }));
  await fireEvent.press(screen.getByRole('button', { name: 'Email' }));
  await act(async () => {
    await jest.runAllTimersAsync();
  });
  expect(screen.getByText('Email demo prepared for this incident.')).toBeVisible();
  expect(screen.queryByText('Share incident')).toBeNull();
});

it('S1 the drawer Copy link action writes the demo destination', async () => {
  const write = jest
    .fn<(text: string, options: Record<string, never>) => Promise<boolean>>()
    .mockResolvedValue(true);
  jest.mocked(requireNativeModule).mockReturnValueOnce({ setStringAsync: write });
  await render(<Gallery />);
  await openComponent('ki-drawer');
  await fireEvent.press(screen.getByRole('button', { name: copy.open }));
  await fireEvent.press(screen.getByRole('button', { name: 'Copy link' }));
  await act(async () => {
    await jest.runAllTimersAsync();
  });
  expect(write).toHaveBeenCalledWith('https://example.com/incidents/demo', {});
  expect(screen.getByText('Incident link copied.')).toBeVisible();
});

it('S2 shows realistic multiline notes in the second textarea example', async () => {
  await render(<Gallery />);
  await openComponent('ki-textarea');
  await advanceExamples(1);
  expect(screen.getByLabelText('Notes').props['value']).toMatch(/\n.{60,}/);
});

it('S3 previews textarea line height and row geometry at 200 percent once', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  await render(<Gallery />);
  await openComponent('ki-textarea');
  const metrics = () => StyleSheet.flatten(screen.getByLabelText('Notes').props['style']);
  const before = metrics();
  expect(before.minHeight).toBe(3 * before.lineHeight + 2 * before.paddingVertical);
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  await fireEvent.press(screen.getByRole('checkbox', { name: copy.largeText }));
  const scaled = metrics();
  expect(scaled.lineHeight).toBe(2 * before.lineHeight);
  expect(scaled.minHeight).toBe(3 * scaled.lineHeight + 2 * before.paddingVertical);
});

it.each([
  ['ki-chip', 1],
  ['ki-chip-group', 0],
] as const)(
  'S1 toggles the authored Design selection on %s in both directions',
  async (tag, index) => {
    await render(<Gallery />);
    await openComponent(tag);
    await advanceExamples(index);
    const design = () => screen.getByRole('togglebutton', { name: 'Design' });
    expect(design().props['accessibilityState']).toMatchObject({ checked: true });
    await fireEvent.press(design());
    expect(design().props['accessibilityState']).toMatchObject({ checked: false });
    await fireEvent.press(design());
    expect(design().props['accessibilityState']).toMatchObject({ checked: true });
  },
);

it.each(['2027-03-05T12:00:00Z', '2030-10-19T12:00:00Z'])(
  'S1 dates conversation history relative to launch on %s',
  async (launch) => {
    jest.setSystemTime(new Date(launch));
    await render(<Gallery />);
    await openComponent('ki-conversation-list');
    for (const label of [
      'Today',
      'Yesterday',
      'Chart review',
      'Weekly report',
      'Layout revisions',
      'January 2025',
      'Getting started',
    ])
      expect(screen.getByText(label)).toBeVisible();
  },
);

it('S1 rejects a slider rendered at the wrong authored position', async () => {
  const page = pages.find(({ tag }) => tag === 'ki-slider');
  const fixture = page?.examples[0];
  const theme = themes[0];
  if (!fixture || !theme) throw new Error('Missing slider fixture or theme');
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={{ ...fixture, props: { ...fixture.props, value: 0 } }} />
    </Presentation>,
  );
  const violations: string[] = [];
  inspectFixtureValue(screen.container, fixture, violations);
  expect(violations).toEqual(
    expect.arrayContaining([
      expect.stringContaining('Volume ki-slider accessible thumb value should be 60'),
      expect.stringContaining('Volume ki-slider visible thumb should be at 60%'),
      expect.stringContaining('Volume ki-slider visible fill should span 60%'),
    ]),
  );
});

it('S1 commits a slider adjustment and keeps both ends of a range independent', async () => {
  await render(<Gallery />);
  await openComponent('ki-slider');
  const adjust = async (label: string, actionName: string, next: number) => {
    const thumb = screen.getByRole('adjustable', { name: label });
    await fireEvent(thumb, 'accessibilityAction', { nativeEvent: { actionName } });
    expect(thumb.props['accessibilityValue'].now).toBe(next);
    expect(StyleSheet.flatten(thumb.props['style']).start).toBe(`${next}%`);
  };
  await adjust('Volume', 'increment', 61);
  await advanceExamples(1);
  await adjust('Price minimum', 'increment', 21);
  await adjust('Price maximum', 'decrement', 79);
  expect(
    screen.getByRole('adjustable', { name: 'Price minimum' }).props['accessibilityValue'].now,
  ).toBe(21);
});

it('S1 connects authored card footer actions and the Projects header destination', async () => {
  await render(<Gallery />);
  await openComponent('ki-card');
  for (const [advance, label] of [
    [0, 'Download'],
    [2, 'Close'],
    [3, 'Bookmark'],
  ] as const) {
    await advanceExamples(advance);
    await fireEvent.press(screen.getByRole('button', { name: label }));
    expect(screen.getByText(`Activated ${label}`)).toBeVisible();
  }
  await advanceExamples(2);
  await fireEvent.press(screen.getByRole('link', { name: 'Projects' }));
  expect(screen.getByText('Opened /projects')).toBeVisible();
});

it('S1 rejects an undersized painted Contrast mode action and accepts usable hit slop', async () => {
  await render(<Gallery />);
  await openComponent('ki-popover');
  await advanceExamples(2);
  const action = screen.getByRole('button', { name: 'Contrast mode' });
  const actionStyle = action.props['style'];
  const flatten = StyleSheet.flatten;
  jest
    .spyOn(StyleSheet, 'flatten')
    .mockImplementation((style) =>
      style === actionStyle ? { width: 24, height: 24 } : flatten(style),
    );
  const violations: string[] = [];
  inspectTouchTargets([action], violations);
  expect(violations).toEqual([
    'target: Contrast mode resolves to 24 × 24 dp; expected at least 44 × 44 dp',
  ]);

  await render(
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Padded action"
      hitSlop={10}
      style={{ width: 24, height: 24 }}
    />,
  );
  const paddedViolations: string[] = [];
  inspectTouchTargets([screen.getByRole('button', { name: 'Padded action' })], paddedViolations);
  expect(paddedViolations).toEqual([]);
});

it('S1 rejects a native editor that replaces an authored initial value with a different value', async () => {
  const page = pages.find(({ tag }) => tag === 'ki-input');
  const fixture = page?.examples.find(({ props }) => props['value'] === 'Ada Lovelace');
  const theme = themes[0];
  if (!fixture || !theme) throw new Error('Missing input fixture or theme');
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={{ ...fixture, props: { ...fixture.props, value: 'Jane Doe' } }} />
    </Presentation>,
  );
  const violations: string[] = [];
  inspectFixtureValue(screen.container, fixture, violations);
  expect(violations).toContain('value: Name ki-input native field value should be “Ada Lovelace”');
});

it('S1 keeps the authored details in their exclusive accordion', async () => {
  await render(<Gallery />);
  await openComponent('ki-accordion');
  const first = { name: 'Who can see my workspace?' };
  const second = { name: 'Can I export my data?' };
  expect(screen.getByRole('button', { ...first, expanded: true })).toBeVisible();
  expect(screen.getByRole('button', { ...second, expanded: false })).toBeVisible();
  expect(screen.getByText('Only people you invite.')).toBeVisible();
  expect(screen.queryByText('Export your data as a CSV.')).toBeNull();

  await fireEvent.press(screen.getByRole('button', second));
  expect(screen.getByRole('button', { ...first, expanded: false })).toBeVisible();
  expect(screen.getByRole('button', { ...second, expanded: true })).toBeVisible();
  expect(screen.queryByText('Only people you invite.')).toBeNull();
  expect(screen.getByText('Export your data as a CSV.')).toBeVisible();
});

it('S4 validates, focuses, submits and resets the authored shipping address', async () => {
  await render(<Gallery />);
  await openComponent('ki-form');
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  await screen.findByLabelText('City Required');
  const city = () => screen.getByLabelText('City Required');
  const send = () => fireEvent.press(screen.getByRole('button', { name: 'Send' }));
  const error = () => screen.getByRole('button', { name: 'City: Required' });
  const { focus, nativeTag, restore } = mockScreenReaderTarget(
    'City Required',
    TextInput.prototype,
  );

  try {
    await send();
    expect(screen.getByText('Check the following fields')).toBeVisible();
    expect(error()).toBeVisible();
    expect(focus.mock.calls).toEqual([[nativeTag]]);
    focus.mockClear();
    await fireEvent.press(error());
    expect(focus.mock.calls).toEqual([[nativeTag]]);

    await fireEvent.changeText(city(), 'Madrid');
    await send();
    expect(screen.getByText('Submitted {"city":"Madrid"}')).toBeVisible();
    expect(screen.queryByText('Check the following fields')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Reset' }));
    expect(city()).toHaveDisplayValue('');
    expect(screen.queryByText('Submitted {"city":"Madrid"}')).toBeNull();
    await send();
    expect(error()).toBeVisible();
  } finally {
    restore();
  }
});

it.each([false, true])(
  'S3 preserves the authored RTL path with an RTL launch of %s',
  async (rtl) => {
    jest.replaceProperty(I18nManager, 'isRTL', rtl);
    await render(<Gallery />);
    await openComponent('ki-breadcrumb');
    await fireEvent.press(screen.getByRole('button', { name: copy.next }));
    await fireEvent.press(screen.getByRole('button', { name: copy.next }));

    const example = screen.getByTestId('example:ki-breadcrumb');
    const launch = screen.queryByText(
      'Relaunch with KIMEN_GALLERY_DIRECTION=rtl to view this example as authored.',
    );
    expectBreadcrumbDirection(example, rtl);
    if (rtl) expect(launch).toBeNull();
    else expect(launch).toBeVisible();
  },
);

it.each([
  ['ios', undefined],
  ['android', expect.any(Number)],
] as const)(
  'S6 keeps the search value centred: line height only off iOS (%s)',
  async (os, lineHeight) => {
    jest.replaceProperty(Platform, 'OS', os);
    await render(<Gallery />);
    const style = StyleSheet.flatten(screen.getByLabelText(copy.search).props['style']);
    // UIKit pins a single-line value to the bottom edge of a fixed line box.
    expect(style.lineHeight).toEqual(lineHeight);
  },
);

it('S6 names what sets a state apart and themes the search keyboard', async () => {
  await render(<Gallery />);
  const search = screen.getByLabelText(copy.search);
  expect(search.props['keyboardAppearance']).toBe('light');
  expect(search.props['selectionColor']).toEqual(expect.any(String));
  await openComponent('ki-button');
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  expect(screen.getByText(/variant secondary/u)).toBeOnTheScreen();
});

it('S15 S38 mounts the toaster example in a screen-sized nonmodal outlet', async () => {
  await render(<Gallery />);
  await openComponent('ki-toaster');
  const outlet = screen.getByTestId('example:ki-toaster');
  expect(StyleSheet.flatten(outlet.props['style'])).toMatchObject({
    position: 'absolute',
    top: 0,
    bottom: 0,
  });
  expect(outlet.props['pointerEvents']).toBe('box-none');
  expect(within(outlet).getByRole('status', { name: /Changes saved/ })).toBeOnTheScreen();
});

function feedbackPage(tag: string) {
  const page = pages.find((candidate) => candidate.tag === tag);
  if (!page) throw new Error(`Missing page ${tag}`);
  return page;
}

function feedbackTheme(id: string) {
  const theme = themes.find((candidate) => candidate.id === id);
  if (!theme) throw new Error(`Missing theme ${id}`);
  return theme;
}

function feedbackExample(page: Page, active: number, theme = feedbackTheme('onmars')) {
  return (
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <ComponentPage page={page} active={active} setActive={jest.fn()} />
    </Presentation>
  );
}

it('S5 shows a named busy skeleton region including the default animated example', async () => {
  const animate = jest.spyOn(Animated, 'loop').mockClear();
  const page = feedbackPage('ki-skeleton');
  const animated = page.examples.findIndex(({ state }) => state?.id === 'animated');
  expect(animated).toBeGreaterThanOrEqual(0);
  expect(page.examples[animated]?.props['animated']).toBeUndefined();
  await render(feedbackExample(page, animated));
  expect(screen.getByLabelText(copy.loadingRegion).props['accessibilityState']).toMatchObject({
    busy: true,
  });
  expect(animate).toHaveBeenCalled();
});

it('S6 S7 pairs decorative status dots with visible names and labels ring states on avatars', async () => {
  const page = feedbackPage('ki-status');
  const decorative = page.examples.findIndex(
    ({ props }) => props['tone'] === 'success' && !props['label'] && !props['ring'],
  );
  const ring = page.examples.findIndex(
    ({ props }) => props['tone'] === 'warning' && props['label'] && props['ring'],
  );
  const sample = (active: number) => feedbackExample(page, active);
  const view = await render(sample(decorative));
  expect(within(screen.getByTestId('example:ki-status')).getByText('Online')).toBeVisible();
  await view.rerender(sample(ring));
  expect(screen.getByRole('image', { name: 'Degraded' })).toBeVisible();
  expect(screen.getByRole('image', { name: copy.service })).toBeVisible();
});

it('S6 S7 demonstrates actual small alert buttons and retains their activation', async () => {
  await render(<Gallery />);
  await openComponent('ki-alert');
  const review = screen.getByRole('button', { name: 'Review' });
  expect(
    review.queryAll(
      (node) => StyleSheet.flatten(node.props['style'])?.backgroundColor !== undefined,
    ).length,
  ).toBeGreaterThan(0);
  await fireEvent.press(review);
  expect(screen.getByText('Activated Review')).toBeVisible();
});

it('S3 S10 S11 demonstrates a ghost action and a timed toast without dismiss', async () => {
  const page = feedbackPage('ki-toast');
  const actionFixture = page.examples[0]?.slots['action']?.[0];
  expect(actionFixture).toMatchObject({
    tag: 'ki-button',
    props: { size: 'sm', variant: 'ghost' },
  });
  const transient = page.examples.findIndex(({ props }) => props['dismissible'] === false);
  expect(Number(page.examples[transient]?.props['duration'])).toBeGreaterThan(0);
  const sample = (active: number) => feedbackExample(page, active);
  const view = await render(sample(0));
  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
  expect(screen.getByText('Activated Undo')).toBeVisible();
  await view.rerender(sample(transient));
  expect(screen.getByText('Not dismissible.')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
});

it('S11 paints the counter separator with the example card surface', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const page = feedbackPage('ki-counter');
  const theme = feedbackTheme('material3');
  await render(feedbackExample(page, 0, theme));
  const card = screen.getByTestId('example:ki-counter');
  const badge = screen.getByTestId('ki-counter', { includeHiddenElements: true });
  const background = StyleSheet.flatten(card.props['style']).backgroundColor;
  expect(StyleSheet.flatten(badge.props['style']).boxShadow).toEqual([
    expect.objectContaining({ color: background }),
  ]);
});

it('S4 keeps the authored empty-state illustration at 64 by 40 dp', async () => {
  const page = feedbackPage('ki-empty-state');
  const active = page.examples.findIndex(({ props }) => props['heading'] === 'Your inbox is clear');
  await render(feedbackExample(page, active));
  const illustration = screen
    .getByTestId('example:ki-empty-state')
    .queryAll((node) => node.type.startsWith('RNSVGSvgView'))[0];
  expect(Number(illustration?.props['bbWidth'])).toBe(64);
  expect(Number(illustration?.props['bbHeight'])).toBe(40);
});

it.each([
  { tag: 'ki-note', title: 'Adding a billing contact', extent: 16, ink: '#085268' },
  { tag: 'ki-alert', title: 'Warning message body.', extent: 16, ink: '#945b05' },
])(
  'S21 uses the inherited tone and size for the $tag custom plus glyph',
  async ({ tag, title, extent, ink }) => {
    const page = feedbackPage(tag);
    const active = page.examples.findIndex((example) =>
      example.children.some((child) => typeof child === 'string' && child.includes(title)),
    );
    const theme = feedbackTheme('onmars');
    await render(feedbackExample(page, active, theme));
    const glyph = screen
      .getByTestId(`example:${tag}`)
      .queryAll((node) => node.type.startsWith('RNSVGSvgView'))[0];
    expect(Number(glyph?.props['bbWidth'])).toBe(extent);
    expect(processColor(glyph?.props['color'])).toBe(processColor(ink));
  },
);

it('S8 displays a written determinate value alongside the accessible progressbar', async () => {
  await render(<Gallery />);
  await openComponent('ki-progress');
  expect(screen.getByText('Starting (0 of 100)')).toBeVisible();
  expect(screen.getByRole('progressbar', { name: 'Starting' })).toHaveAccessibilityValue({
    min: 0,
    max: 100,
    now: 0,
  });
});

it('S25 projects an authored FAB menu item anchor as a single navigation action', async () => {
  const page = pages.find(({ tag }) => tag === 'ki-fab-menu-item');
  const example = page?.examples.find((node) => node.props['href'] === '/events/new');
  const theme = themes.find((entry) => entry.id === 'onmars');
  if (!example || !theme) throw new Error('Missing authored FAB menu item or theme');
  expect(example.children).toEqual(['New event link']);
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={example} />
    </Presentation>,
  );
  expect(screen.getAllByRole('link', { name: 'New event link' })).toHaveLength(1);
  expect(screen.queryByRole('menuitem')).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: 'New event link' }));
  expect(screen.getByText(copy.openedRoute('/events/new'))).toBeVisible();
});

it('S17 projects the neutral authored link with its own styling', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  const page = pages.find(({ tag }) => tag === 'ki-link');
  const example = page?.examples.find(
    (node) =>
      node.props['variant'] === 'neutral' &&
      node.children.some((child) => typeof child !== 'string' && child.tag === 'ki-link'),
  );
  const theme = themes.find((entry) => entry.id === 'onmars');
  if (!example || !theme) throw new Error('Missing authored neutral link or theme');
  expect(example.children).toEqual([
    expect.objectContaining({
      tag: 'ki-link',
      props: expect.objectContaining({ variant: 'neutral', underline: 'hover' }),
    }),
  ]);
  const view = await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={example} />
    </Presentation>,
  );
  const linkStyle = () => StyleSheet.flatten(screen.getByText('Changelog').props['style']);
  expect(linkStyle()).toMatchObject({
    color: '#181613',
    fontSize: 13,
    textDecorationLine: 'underline',
  });
  expect(screen.getAllByRole('link', { name: 'Changelog' })).toHaveLength(1);
  const link = () => screen.getByRole('link', { name: 'Changelog' });
  await fireEvent(link(), 'hoverIn');
  await fireEvent(link(), 'hoverOut');
  expect(linkStyle().textDecorationLine).toBe('none');
  await view.rerender(
    <Presentation theme={theme} settings={{ ...initialAppearance(theme.id), largeText: true }}>
      <Example node={example} />
    </Presentation>,
  );
  expect(linkStyle().fontSize).toBe(26);
  await fireEvent.press(link());
  expect(screen.getByText(copy.openedRoute('#changelog'))).toBeVisible();
});

it('S19 preserves the selected bookmark SVG fill', async () => {
  const page = pages.find(({ tag }) => tag === 'ki-icon-button');
  const selected = page?.examples.find(
    (node) =>
      node.props['label'] === 'Bookmark' &&
      node.props['variant'] === 'outline' &&
      node.props['selected'],
  );
  const theme = themes.find((entry) => entry.id === 'onmars');
  if (!selected || !theme) throw new Error('Missing selected bookmark or theme');
  expect(selected.slots['selectedSlot']).toEqual([
    expect.objectContaining({
      tag: 'svg',
      props: expect.objectContaining({ fill: 'currentColor' }),
    }),
  ]);
  expect(selected.slots['selectedSlot']?.[0]).not.toEqual(
    expect.objectContaining({ props: expect.objectContaining({ nativeGlyph: 'bookmark' }) }),
  );
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={selected} />
    </Presentation>,
  );
  const toggle = screen.getByRole('togglebutton', { name: 'Bookmark' });
  const [glyph] = toggle.queryAll((node) => String(node.type).startsWith('RNSVGSvg'));
  expect(glyph?.props['color']).toBe('#ffffff');
  expect(glyph?.props['bbWidth']).toBe(20);
  expect(
    toggle
      .queryAll((node) => String(node.type).startsWith('RNSVGGroup'))
      .map((node) => node.props['fill']),
  ).toContainEqual({ type: 2 });
  expectSvgOutput(toggle, authoredSvgShapes(selected));
});

it('279 S8 supplies a visible link to the QR payload in the host example', async () => {
  await render(<Gallery />);
  await openComponent('ki-qr');
  expect(screen.getByRole('image', { name: 'Open onmars.dev on your phone' })).toBeOnTheScreen();
  expect(screen.getByRole('link', { name: 'https://onmars.dev' })).toBeVisible();
});

it('123 S6 renders carousel slide titles and supporting text separately', async () => {
  await render(<Gallery />);
  await openComponent('ki-carousel-item');
  const title = screen.getByText('Publish your first surface');
  const body = screen.getByText('Add components from the catalog and choose a theme.');
  expect(title).toBeVisible();
  expect(body).toBeVisible();
  expect(Number(StyleSheet.flatten(title.props['style']).fontWeight)).toBeGreaterThan(
    Number(StyleSheet.flatten(body.props['style']).fontWeight),
  );
});

it('019 S1 uses a locally embedded portrait for the Ada Lovelace example', async () => {
  await render(<Gallery />);
  await openComponent('ki-avatar');
  expect(screen.getByRole('image', { name: 'Ada Lovelace' })).toBeVisible();
  const portraits = screen.container.queryAll((node) => node.type.startsWith('Image'));
  expect(
    portraits.some((image) => {
      const source = image.props['source'] as { uri?: string } | undefined;
      return source?.uri?.startsWith('data:image/jpeg;base64,');
    }),
  ).toBe(true);
});

it('S12 S24 presents authored navigation destinations as single native controls', async () => {
  const theme = themes.find(({ id }) => id === 'onmars');
  const mobile = pages.find(({ tag }) => tag === 'ki-mobile-nav-item')?.examples[0];
  const tree = pages
    .find(({ tag }) => tag === 'ki-tree-item')
    ?.examples.find((node) => node.props['selection'] === 'none');
  if (!theme || !mobile || !tree) throw new Error('Expected navigation fixtures');
  const view = await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={mobile} />
    </Presentation>,
  );
  expect(screen.queryAllByRole('link', { name: 'Inbox' })).toHaveLength(0);
  const inbox = screen.getByRole('tab', { name: 'Inbox' });
  expect(inbox.props['accessibilityState']).toMatchObject({ selected: true });
  await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
  expect(inbox.props['accessibilityState']).toMatchObject({ selected: false });
  await fireEvent.press(inbox);
  expect(inbox.props['accessibilityState']).toMatchObject({ selected: true });
  expect(screen.getByText(copy.openedRoute('#inbox'))).toBeOnTheScreen();
  await view.rerender(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={tree} />
    </Presentation>,
  );
  expect(screen.getAllByRole('link', { name: 'Reference' })).toHaveLength(1);
  await fireEvent.press(screen.getByRole('link', { name: 'Reference' }));
  expect(screen.getByText(copy.openedRoute('#reference'))).toBeOnTheScreen();
});

it('S14 presents breadcrumb anchors with the same native treatment as href rows', async () => {
  const theme = themes.find(({ id }) => id === 'onmars');
  const node = pages.find(({ tag }) => tag === 'ki-breadcrumb-item')?.examples[0];
  if (!theme || !node) throw new Error('Expected gallery fixture');
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={node} />
    </Presentation>,
  );
  expect(screen.getAllByRole('link')).toHaveLength(2);
  expect(StyleSheet.flatten(screen.getByText('Projects').props['style'])).toEqual(
    StyleSheet.flatten(screen.getByText('Workspace').props['style']),
  );
});

it('S8 paints decorative tab SVGs with the selected and unselected label ink', async () => {
  const theme = themes.find(({ id }) => id === 'material3');
  const node = pages
    .find(({ tag }) => tag === 'ki-tabs')
    ?.examples.find(({ props }) => props['label'] === 'Primary mail');
  if (!theme || !node) throw new Error('Expected gallery fixture');
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={node} />
    </Presentation>,
  );
  const ink = (name: string) => StyleSheet.flatten(screen.getByText(name).props['style']).color;
  const image = (name: string) =>
    screen
      .getByRole('tab', { name })
      .queryAll((item) => String(item.type).startsWith('RNSVGSvg'))[0];
  expect(image('Inbox')?.props['color']).toBe(ink('Inbox'));
  expect(image('Sent')?.props['color']).toBe(ink('Sent'));
  await fireEvent.press(screen.getByRole('tab', { name: 'Sent' }));
  expect(image('Sent')?.props['color']).toBe(ink('Sent'));
});

it('S1 S2 demonstrates compact disclosure at 200% preview text and scales an authored link caption', async () => {
  const theme = themes.find(({ id }) => id === 'onmars');
  const stepper = pages.find(({ tag }) => tag === 'ki-stepper')?.examples[0];
  const step = pages.find(({ tag }) => tag === 'ki-step')?.examples[0];
  if (!theme || !stepper || !step) throw new Error('Expected stepper fixtures');
  const settings = { ...initialAppearance(theme.id), largeText: true };
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  const view = await render(
    <Presentation theme={theme} settings={settings}>
      <Example node={stepper} />
    </Presentation>,
  );
  await fireEvent(screen.getByTestId('ki-stepper'), 'layout', {
    nativeEvent: { layout: { width: 360 } },
  });
  const summary = screen.getByRole('button', { name: 'Step 3 of 3, Checkout progress' });
  expect(summary.props['accessibilityState']).toMatchObject({ expanded: false });
  await fireEvent.press(summary);
  expect(screen.getByRole('link', { name: 'Cart, Completed' })).toBeOnTheScreen();
  await view.rerender(
    <Presentation theme={theme} settings={settings}>
      <Example node={step} />
    </Presentation>,
  );
  expect(StyleSheet.flatten(screen.getByText('Workspace').props['style']).fontSize).toBe(26);
});

it.each([
  ['ki-tab', 'Email delivery preferences.'],
  ['ki-tabs', 'Email delivery preferences.'],
  ['ki-tab-panel', 'Manage notification preferences.'],
] as const)('S1 renders meaningful settings content in %s', async (tag, content) => {
  const theme = themes.find(({ id }) => id === 'onmars');
  const node = pages.find((page) => page.tag === tag)?.examples[0];
  if (!theme || !node) throw new Error('Expected gallery fixture');
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={node} />
    </Presentation>,
  );
  expect(screen.getByText(content)).toBeOnTheScreen();
});

it('S1 preserves the six-line ShowMore preview and expands to all eight lines', async () => {
  await render(<Gallery />);
  await openComponent('ki-show-more');
  await advanceExamples(3);
  const preview = screen.getByLabelText('Code preview');
  expect(preview).toBeOnTheScreen();
  expect(screen.getByText(/Checking services\s+Billing API: ready/u)).toBeOnTheScreen();
  expect(screen.queryByText(/Deployment complete$/u)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Show all 8 lines' }));
  expect(screen.getByText(/Deployment complete$/u)).toBeOnTheScreen();
});

it('S1 renders the authored sparkline at its 80 by 20 aspect', async () => {
  await render(<Gallery />);
  await openComponent('ki-stat');
  await advanceExamples(5);
  const [chart] = screen
    .getByTestId('example:ki-stat')
    .queryAll((node) => String(node.type).startsWith('RNSVGSvgView'));
  expect(chart).toBeOnTheScreen();
  expect(chart?.props).toMatchObject({ bbWidth: 80, bbHeight: 20 });
});

it('S1 preserves the authored table row heading and its cell context', async () => {
  await render(<Gallery />);
  await openComponent('ki-table');
  expect(screen.getByLabelText('Billing, Status, Ready')).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Select Billing' })).toBeOnTheScreen();
});

it.each([
  ['onmars', 'JetBrains Mono'],
  ['material3', 'Roboto Mono'],
])(
  'S1 renders the description commit using the %s code font beside its copy action',
  async (theme, font) => {
    await render(<Gallery />);
    await openComponent('ki-description');
    await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
    await fireEvent.press(screen.getByRole('radio', { name: theme }));
    const sha = screen.getByText('9f3c2e1');
    expect(StyleSheet.flatten(sha.props['style']).fontFamily).toBe(font);
    expect(screen.getByRole('button', { name: 'Copy commit' })).toBeOnTheScreen();
  },
);

it('S1 keeps the authored inline timeline summary together', async () => {
  await render(<Gallery />);
  await openComponent('ki-timeline');
  expect(screen.getByText('Luis Perez merged a fix')).toBeOnTheScreen();
});

it('S1 [009 S1] [009 S15] exposes both generated card actions and independent secondary buttons', async () => {
  const theme = themes.find(({ id }) => id === 'onmars');
  const page = pages.find(({ tag }) => tag === 'ki-card');
  if (!theme || !page) throw new Error('Missing card gallery');
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <TestPage page={page} />
    </Presentation>,
  );
  for (const [advance, label] of [
    [0, 'Download'],
    [2, 'Close'],
    [3, 'Bookmark'],
  ] as const) {
    await advanceExamples(advance);
    const control = screen.getByRole('button', { name: label });
    const paint = () => {
      const surface = control.queryAll(
        (node) => StyleSheet.flatten(node.props['style'])?.borderWidth > 0,
      )[0];
      if (!surface) throw new Error('Missing secondary button paint');
      return StyleSheet.flatten(surface.props['style']);
    };
    const rest = paint();
    expect(rest.borderWidth).toBeGreaterThan(0);
    await fireEvent(control, 'pressIn');
    expect(paint()).not.toEqual(rest);
    await fireEvent(control, 'pressOut');
    await fireEvent.press(control);
    expect(screen.getByText(`Activated ${label}`)).toBeVisible();
  }
  const link = screen.getByRole('link', { name: 'Search index rebuild' });
  expect(
    StyleSheet.flatten(
      screen.getByText('Search index rebuild', { includeHiddenElements: true }).props['style'],
    ).textDecorationLine,
  ).toBe('underline');
  await fireEvent.press(link);
  expect(screen.getByText('Opened #incident-42')).toBeVisible();
  await advanceExamples(1);
  const button = screen.getByRole('button', { name: 'Preview report' });
  expect(
    StyleSheet.flatten(
      screen.getByText('Preview report', { includeHiddenElements: true }).props['style'],
    ).textDecorationLine,
  ).toBe('underline');
  await fireEvent.press(button);
  expect(screen.getByText('Activated Preview report')).toBeVisible();
});

it('S1 [009 S1] [085 S20] styles card headings with emphasis and matches rich disclosure typography', async () => {
  const theme = themes.find(({ id }) => id === 'onmars');
  const cardPage = pages.find(({ tag }) => tag === 'ki-card');
  const detailsPage = pages.find(({ tag }) => tag === 'ki-details');
  if (!theme || !cardPage || !detailsPage) throw new Error('Missing layout gallery');
  const show = (page: Page) => (
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <TestPage page={page} />
    </Presentation>
  );
  const card = await render(show(cardPage));
  const heading = screen.getByRole('header', { name: 'Monthly report' });
  expect(StyleSheet.flatten(heading.props['style'])).toMatchObject({
    fontSize: 18,
    fontWeight: 700,
  });
  expect(screen.getByRole('image', { name: 'Low green hills under a pale sky' })).toBeVisible();
  await card.unmount();
  await render(show(detailsPage));
  const plain = screen.getByText('Who can see my workspace?');
  const { fontSize, fontWeight, lineHeight } = StyleSheet.flatten(plain.props['style']);
  await advanceExamples(1);
  const summary = screen.getByRole('button', { name: 'Workspace settings' });
  expect(
    StyleSheet.flatten(within(summary).getByText('Workspace settings').props['style']),
  ).toMatchObject({ fontSize, fontWeight, lineHeight });
});

it('S1 [020 S2] shows both vertical dividers stretching between toolbar labels', async () => {
  await render(<Gallery />);
  await openComponent('ki-divider');
  await advanceExamples(1);
  const rules = screen.getAllByTestId('ki-divider', { includeHiddenElements: true });
  expect(rules).toHaveLength(2);
  for (const rule of rules) {
    expect(StyleSheet.flatten(rule.props['style'])).toMatchObject({
      alignSelf: 'stretch',
      width: expect.any(Number),
    });
    expect(StyleSheet.flatten(rule.props['style']).width).toBeGreaterThan(0);
    const row = rule.parent;
    if (!row) throw new Error('Missing divider row');
    expect(StyleSheet.flatten(row.props['style']).flexDirection).toBe('row');
    for (const caption of ['Edit', 'Share', 'Delete'])
      expect(within(row).getByText(caption)).toBeVisible();
  }
});

it.each(
  themes.flatMap((theme) =>
    (
      [
        ['ki-card', 7, 'Projects'],
        ['ki-list-item', 0, 'Reports'],
      ] as const
    ).map(([tag, index, label]) => ({ theme, tag, index, label })),
  ),
)(
  'S3 doubles standalone $tag link text in the $theme.id large preview',
  async ({ theme, tag, index, label }) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
    const node = pages.find((page) => page.tag === tag)?.examples[index];
    if (!node) throw new Error('Missing link fixture');
    const appearance = initialAppearance(theme.id);
    const show = (largeText: boolean) => (
      <Presentation theme={theme} settings={{ ...appearance, largeText }}>
        <Example node={node} />
      </Presentation>
    );
    const view = await render(show(false));
    const text = () => within(screen.getByRole('link', { name: label })).getByText(label);
    const before = StyleSheet.flatten(text().props['style']);
    expect(before.fontSize).toBeGreaterThan(0);
    expect(before.lineHeight).toBeGreaterThan(0);
    await view.rerender(show(true));
    expect(StyleSheet.flatten(text().props['style'])).toMatchObject({
      fontSize: before.fontSize * 2,
      lineHeight: before.lineHeight * 2,
    });
  },
);

it('S3 [074 S2] [016 S2] uses real wrapping stack actions and realistic list-item content', async () => {
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
  const theme = themes.find(({ id }) => id === 'onmars');
  const node = pages.find(({ tag }) => tag === 'ki-stack')?.examples[0];
  if (!theme || !node) throw new Error('Missing stack fixture');
  const stack = await render(
    <Presentation theme={theme} settings={{ ...initialAppearance(theme.id), largeText: true }}>
      <View style={{ width: 320 }}>
        <Example node={node} />
      </View>
    </Presentation>,
  );
  const toolbar = screen
    .getAllByTestId('ki-stack')
    .find(
      (node) =>
        within(node).queryByText('Order summary') &&
        StyleSheet.flatten(node.props['style']).justifyContent === 'space-between',
    );
  expect(toolbar).toBeDefined();
  if (!toolbar) throw new Error('Missing toolbar');
  expect(StyleSheet.flatten(toolbar.props['style']).flexWrap).toBe('wrap');
  const title = within(toolbar).getByText('Order summary');
  expect(StyleSheet.flatten(title.props['style']).fontSize).toBe(30);
  expect(StyleSheet.flatten(title.parent?.props['style'])).toMatchObject({
    flexGrow: 1,
    flexShrink: 1,
    maxWidth: '100%',
  });
  for (const label of ['Cancel', 'Save'])
    await fireEvent.press(within(toolbar).getByRole('button', { name: label }));
  expect(screen.getByText('Activated Save')).toBeVisible();
  await stack.unmount();
  await render(<Gallery />);
  await openComponent('ki-list-item');
  for (const label of ['Quarterly report', 'Updated 2 days ago', '1.2 MB'])
    expect(screen.getByText(label)).toBeVisible();
  const icon = screen.getByTestId('ki-icon', { includeHiddenElements: true });
  expect(icon).toBeOnTheScreen();
  expect(visible(icon)).toBe(true);
  expect(icon.props['accessibilityElementsHidden']).toBe(true);
  expect(icon.queryAll((host) => host.type === 'RNSVGPath').length).toBeGreaterThan(0);
});

it('S1 preserves the authored S9 flat meter bar overrides in the rendered fixture', async () => {
  const theme = themes.find(({ id }) => id === 'onmars');
  const flat = pages
    .find(({ tag }) => tag === 'ki-meter')
    ?.examples.find(({ props }) => props['label'] === 'Flat bar');
  if (!flat || !theme) throw new Error('Missing flat meter fixture');
  await render(
    <Presentation theme={theme} settings={initialAppearance(theme.id)}>
      <Example node={flat} />
    </Presentation>,
  );
  expect(flat.tokenOverrides).toMatchObject({
    'ki-meter-track-radius': 2,
    'ki-meter-track-edge-width': 0,
    'ki-meter-track-size': 6,
  });
  const root = screen.getByTestId('ki-meter', { includeHiddenElements: true });
  const edge = root.queryAll(
    (node) => node.type === 'View' && StyleSheet.flatten(node.props['style'])?.borderRadius === 2,
  );
  expect(edge.some((node) => StyleSheet.flatten(node.props['style'])?.borderWidth === 0)).toBe(
    true,
  );
  expect(
    root
      .queryAll((node) => node.type.startsWith('RNSVGSvgView'))
      .some((node) => node.props['vbHeight'] === 6),
  ).toBe(true);
});

it.each([
  'Runs per day',
  'Runs by weekday',
  'Runs by team and day',
  'Workspace activation',
  'Model evaluation',
  'Team share',
])(
  'S3 previews %s SVG geometry and text at the same effective 200 percent scale',
  async (heading) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...Dimensions.get('window'), fontScale: 1 });
    const theme = themes.find(({ id }) => id === 'onmars');
    const example = pages
      .find(({ tag }) => tag === 'ki-chart')
      ?.examples.find(({ props }) => props['heading'] === heading);
    if (!theme || !example) throw new Error('Missing authored chart fixture');
    const preview = (largeText: boolean) => (
      <Presentation theme={theme} settings={{ ...initialAppearance(theme.id), largeText }}>
        <Example node={example} />
      </Presentation>
    );
    const view = await render(preview(false));
    const geometry = () => {
      const root = screen.getByTestId('ki-chart');
      const svg = root.queryAll((node) => node.type.startsWith('RNSVGSvgView'))[0];
      const label = root.queryAll((node) => node.type === 'RNSVGText')[0];
      if (!svg || !label) throw new Error('Expected plot and labels');
      return {
        width: Number(svg.props['bbWidth']),
        height: Number(svg.props['bbHeight']),
        size: Number((label.props['font'] as { fontSize: number | string }).fontSize),
      };
    };
    const normal = geometry();
    await view.rerender(preview(true));
    expect(geometry()).toEqual({
      width: normal.width * 2,
      height: normal.height * 2,
      size: normal.size * 2,
    });
  },
);

it('S4 supplies an intake control in the opening attachment-enabled composer', async () => {
  await openComposer('Message Kimen Assistant');
  await fireEvent.press(screen.getByRole('button', { name: 'Attach files' }));
  expect(screen.getByRole('button', { name: 'Remove incidents-q3.csv' })).toBeVisible();
});

it.each([
  ['onmars', '#5e5953'],
  ['material3', '#49454f'],
])('S4 projects numbered reasoning steps with matching %s supporting ink', async (theme, ink) => {
  await render(<Gallery />);
  await openComponent('ki-reasoning');
  await fireEvent.press(screen.getByRole('button', { name: copy.settings }));
  await fireEvent.press(screen.getByRole('radio', { name: theme }));
  await fireEvent.press(screen.getByRole('button', { name: copy.next }));
  const step = screen.getByText('1. Check the inputs.');
  expect(step).toBeVisible();
  expect(screen.getByText('2. Read the field rules.')).toBeVisible();
  expect(StyleSheet.flatten(step.props['style']).color).toBe(ink);
});

it('S4 exposes transcript playback, seek and copy in the populated fixture', async () => {
  const write = jest
    .fn<(text: string, options: Record<string, never>) => Promise<boolean>>()
    .mockResolvedValue(true);
  jest.mocked(requireNativeModule).mockReturnValueOnce({ setStringAsync: write });
  await render(<Gallery />);
  await openComponent('ki-transcript');
  await fireEvent.press(screen.getByRole('button', { name: 'Copy transcript' }));
  expect(write).toHaveBeenCalledWith(
    expect.stringContaining('0:04 Leo Gold is still weak on white.'),
    {},
  );
  expect(
    screen.getByText('Gold is still weak on white. We print the values next to it.').props[
      'accessibilityState'
    ],
  ).toMatchObject({ selected: true });
  await fireEvent.press(screen.getByRole('button', { name: 'Play from 0:00' }));
  expect(
    screen.getByText('Let’s look at the dark palette before Friday.').props['accessibilityState'],
  ).toMatchObject({ selected: true });
});
