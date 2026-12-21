// @native:ki-reasoning
// @spec:118-ki-reasoning
import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Fragment, useState } from 'react';
import { Animated, Dimensions, I18nManager, Pressable, Text } from 'react-native';
import { first, announce, hosts, renderThemed, styles, themed } from './support.js';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { KiReasoning } from '@kimen/react-native/ki-reasoning';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiReasoningTokens } from '@kimen/react-native/theme/onmars/ki-reasoning';

const options = {
  groups: [KiButtonTokens, KiIconTokens, KiIconButtonTokens, KiSpinnerTokens, KiReasoningTokens],
};

it('S2 preserves state and reading order when keyed step fragments move', async () => {
  const warnings = jest.spyOn(console, 'error');
  function Counter({ label }: { label: string }) {
    const [count, setCount] = useState(0);
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          setCount(count + 1);
        }}
      >
        <Text>
          {label} {count}
        </Text>
      </Pressable>
    );
  }

  function steps(labels: readonly string[]) {
    return (
      <KiReasoning open>
        {labels.map((label) => (
          <Fragment key={label}>
            {label}
            {2}
            <Counter key="score" label={label} />
          </Fragment>
        ))}
      </KiReasoning>
    );
  }

  const view = await renderThemed(steps(['First', 'Second']), options);
  await fireEvent.press(screen.getByRole('button', { name: 'First 0' }));
  expect(screen.getByRole('button', { name: 'First 1' })).toBeOnTheScreen();
  await view.rerender(themed(steps(['Second', 'First']), options));
  expect({
    counters: screen.getAllByText(/^(First|Second) [01]$/u).map(({ props }) => {
      const children: unknown = props.children;
      return Array.isArray(children) ? children.join('') : String(children);
    }),
    duplicateKeys: warnings.mock.calls.some(([message]) => String(message).includes('same key')),
  }).toEqual({ counters: ['Second 0', 'First 1'], duplicateKeys: false });
  expect(screen.getAllByText('2')).toHaveLength(2);
});

it('S1 S2 S3 S4 S7 keeps steps collapsed by default and updates open steps and duration', async () => {
  const view = await renderThemed(
    <KiReasoning>
      <Text>First</Text>
    </KiReasoning>,
    options,
  );
  expect(screen.getByRole('button', { name: 'Thinking…' }).props.accessibilityState).toMatchObject({
    expanded: false,
  });
  expect(screen.queryByText('First')).toBeNull();
  await view.rerender(
    themed(
      <KiReasoning open>
        <Text>First</Text>
        <Text>Second</Text>
      </KiReasoning>,
      options,
    ),
  );
  expect(screen.getByText('First')).toBeOnTheScreen();
  expect(screen.getByText('Second')).toBeOnTheScreen();
  await view.rerender(
    themed(
      <KiReasoning open status="done" duration={12000}>
        <Text>First</Text>
        <Text>Second</Text>
      </KiReasoning>,
      options,
    ),
  );
  expect(
    screen.getByRole('button', { name: 'Thought for 12 seconds' }).props.accessibilityState,
  ).toMatchObject({ expanded: true });
  expect(screen.getByText('Second')).toBeOnTheScreen();
  await view.rerender(
    themed(
      <KiReasoning status="done" duration={1000} singularDurationLabel="{seconds} segundo" />,
      options,
    ),
  );
  expect(screen.getByRole('button', { name: '1 segundo' })).toBeOnTheScreen();
});

it('S5 S13 S14 toggles twice on the same native summary and emits both resulting states', async () => {
  const onKiToggle = jest.fn();
  await renderThemed(
    <KiReasoning onKiToggle={onKiToggle}>
      <Text>First</Text>
    </KiReasoning>,
    options,
  );
  const button = screen.getByRole('button', { name: 'Thinking…' });
  await fireEvent(button, 'accessibilityTap');
  expect(screen.getByText('First')).toBeOnTheScreen();
  await fireEvent.press(button);
  expect(screen.queryByText('First')).toBeNull();
  expect(onKiToggle.mock.calls).toEqual([[{ open: true }], [{ open: false }]]);
  expect(screen.getByText('Thinking…').props.selectable).not.toBe(true);
});

it('S6 announces completion once while collapsed', async () => {
  const spoken = announce();
  const view = await renderThemed(
    <KiReasoning>
      <Text>Hidden</Text>
    </KiReasoning>,
    options,
  );
  await view.rerender(
    themed(
      <KiReasoning status="done">
        <Text>Still hidden</Text>
      </KiReasoning>,
      options,
    ),
  );
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Thought', { queue: true });
  expect(screen.getByRole('button', { name: 'Thought' }).props.accessibilityState).toMatchObject({
    expanded: false,
  });
  expect(screen.queryByText('Still hidden')).toBeNull();
});

it('S8 S9 S10 S11 S12 carries theme, RTL, reduced motion and font scaling', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const screenSize = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...screenSize, fontScale: 2 });
  await renderThemed(
    <KiReasoning open>
      <Text>Steps</Text>
    </KiReasoning>,
    {
      ...options,
      density: 'touch',
      theme: (input) =>
        selectNativeTheme({ ...input, reducedMotion: true, increasedContrast: true }),
      tokens: {
        'ki-reasoning-fg': '#100010',
        'ki-reasoning-bg': '#eeeeee',
        'ki-reasoning-border': '#222222',
      },
    },
  );
  const button = screen.getByRole('button', { name: 'Thinking…' });
  expect(styles(button)).toMatchObject({
    direction: 'rtl',
    minHeight: 44,
    minWidth: 44,
    backgroundColor: '#eeeeee',
  });
  expect(styles(screen.getByText('Thinking…'))).toMatchObject({ color: '#100010' });
  expect(screen.getByText('Thinking…').props.allowFontScaling).not.toBe(false);
  expect(screen.getByText('Thinking…').props.numberOfLines).toBeUndefined();
  expect(hosts('View').some((node) => styles(node).borderStartColor === '#222222')).toBe(true);
});

it('S10 keeps the open reasoning summary and rule visible in increased contrast', async () => {
  await renderThemed(<KiReasoning open>Steps</KiReasoning>, { ...options, theme: increasedTheme });
  const summary = screen.getByRole('button', { name: 'Thinking…' });
  const page = increasedTheme().tokens['ki-surface-base'];
  const rule = first(hosts('View').filter((node) => styles(node).borderStartWidth !== undefined));
  expect(
    formContrast(
      String(styles(screen.getByText('Thinking…')).color),
      String(styles(summary).backgroundColor),
      page,
    ),
  ).toBeGreaterThanOrEqual(4.5);
  expect(formContrast(String(styles(rule).borderStartColor), page, page)).toBeGreaterThanOrEqual(3);
});

it('S9 S12 distinguishes a held summary and stops the thinking animation under reduced motion', async () => {
  const view = await renderThemed(<KiReasoning />, options);
  const summary = () => screen.getByRole('button', { name: 'Thinking…' });
  const rest = styles(summary()).backgroundColor;
  expect(Animated.loop).toHaveBeenCalled();
  await fireEvent(summary(), 'pressIn');
  expect(styles(summary()).backgroundColor).not.toBe(rest);
  expect(styles(summary()).transform).toEqual([{ scale: 0.98 }]);
  await fireEvent(summary(), 'pressOut');
  expect(styles(summary()).backgroundColor).toBe(rest);
  jest.mocked(Animated.loop).mockClear();
  await view.rerender(
    themed(<KiReasoning />, {
      ...options,
      theme: (input) => selectNativeTheme({ ...input, reducedMotion: true }),
    }),
  );
  expect(styles(screen.getByText('Thinking…')).color).toBe('#5e5953');
  expect(Animated.loop).not.toHaveBeenCalled();
});
