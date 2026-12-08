// @spec:277-react-native-foundation
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { useState } from 'react';
import type * as ReactNative from 'react-native';
import { View } from 'react-native';
import { themes } from '../generated/registry';
import { ComponentPage, pages } from '../src/Gallery';
import { Presentation } from '../src/Presentation';
import { copy } from '../src/copy';
import type { Fixture, Page } from '../src/model';
import { initialAppearance } from '../src/model';
import { renderedText } from './rendered-invariants';

jest.mock('expo', () => ({ requireNativeModule: jest.fn() }));

jest.mock('react-native', () => {
  const native = jest.requireActual<typeof ReactNative>('react-native');
  // The Jest renderer has no window insets.
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(native),
      SafeAreaView: { value: native.View },
    },
  );
});

// Decorative components are hidden from assistive technology but still
// identifiable by automation.
const hidden = { includeHiddenElements: true };

function TestPage({ page }: { readonly page: Page }) {
  const [active, setActive] = useState(0);
  return <ComponentPage page={page} active={active} setActive={setActive} />;
}

// An overlay sets the identifier on its surface, which exists only while it
// is presented; its trigger belongs to the app.
const overlays = new Set([
  'ki-dialog',
  'ki-drawer',
  'ki-fab-menu',
  'ki-menu',
  'ki-notification-center',
  'ki-popover',
  'ki-user-menu',
]);

// Demonstrations add gallery controls around the component, and an overlay
// surface leaves its trigger outside, so only plain examples compare the
// root's text with the whole example.
const plain = (fixture: Fixture) =>
  typeof fixture !== 'string' && fixture.state?.demo === undefined && !overlays.has(fixture.tag);

it.each(pages)(
  'S11 sets the testID of every $tag on its outermost native view',
  async (page) => {
    const [theme] = themes;
    if (!theme) throw new Error('The gallery has no theme');
    await render(
      <Presentation theme={theme} settings={initialAppearance(theme.id)}>
        <View style={{ width: 320 }}>
          <TestPage page={page} />
        </View>
      </Presentation>,
    );
    const missing: string[] = [];
    const total = page.examples.length;
    for (const [state, fixture] of page.examples.entries()) {
      await act(async () => {
        await jest.advanceTimersByTimeAsync(500);
      });
      const example = screen.getByTestId(`example:${page.tag}`);
      // Nested members of a closed overlay are not mounted, so each state
      // checks its outermost component.
      if (
        typeof fixture !== 'string' &&
        !overlays.has(fixture.tag) &&
        within(example).queryAllByTestId(fixture.tag, hidden).length === 0
      )
        missing.push(`${fixture.tag} in ${page.tag} state ${state + 1}`);
      if (typeof fixture !== 'string' && plain(fixture)) {
        const [root] = within(example).queryAllByTestId(fixture.tag, hidden);
        // Inline text views nest inside the gallery's own Text, and a reveal
        // control may precede the component.
        if (root && root.type !== 'Text' && !renderedText(example).endsWith(renderedText(root)))
          missing.push(`${fixture.tag} root in ${page.tag} state ${state + 1}`);
      }
      if (total === 1) continue;
      const last = state === total - 1;
      if (!last) await fireEvent.press(screen.getByRole('button', { name: copy.next }));
    }
    expect(missing).toEqual([]);
  },
  20_000,
);
