import { afterEach, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';
import { KiContextMeter } from '@kimen/react-native/ki-context-meter';
import { KiPlanStep } from '@kimen/react-native/ki-plan-step';
import { KiReasoning } from '@kimen/react-native/ki-reasoning';
import { KiSource } from '@kimen/react-native/ki-source';
import { KiSources } from '@kimen/react-native/ki-sources';
import { KiToolCall } from '@kimen/react-native/ki-tool-call';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as meter } from '@kimen/react-native/theme/onmars/ki-context-meter';
import { tokens as reasoning } from '@kimen/react-native/theme/onmars/ki-reasoning';
import { tokens as source } from '@kimen/react-native/theme/onmars/ki-source';
import { tokens as sources } from '@kimen/react-native/theme/onmars/ki-sources';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as step } from '@kimen/react-native/theme/onmars/ki-plan-step';
import { tokens as tool } from '@kimen/react-native/theme/onmars/ki-tool-call';
import { renderThemed, themed } from './support.js';

const options = { groups: [icon, spinner, meter, reasoning, source, sources, step, tool] };

afterEach(() => {
  jest.restoreAllMocks();
});

it.each([
  [
    'Context used: 10%',
    'Files',
    <KiContextMeter used={10} max={100} segments={[{ label: 'Files', value: 10 }]} />,
  ],
  ['Read To do', 'Step detail', <KiPlanStep text="Read" detail="Step detail" />],
  [
    'Thinking…',
    'Reasoning details',
    <KiReasoning>
      <Text>Reasoning details</Text>
    </KiReasoning>,
  ],
  ['search Pending', 'Tool result', <KiToolCall name="search" output="Tool result" />],
  [
    '1 source',
    'Study',
    <KiSources>
      <KiSource sourceTitle="Study" href="/study" />
    </KiSources>,
  ],
])('registers the current Android disclosure action for %s', async (name, body, component) => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(component, options);
  const summary = screen.getByRole('button', { name });
  expect(summary.props.accessibilityActions).toEqual([{ name: 'expand' }]);
  await fireEvent(summary, 'accessibilityAction', { nativeEvent: { actionName: 'expand' } });
  await fireEvent(summary, 'accessibilityAction', { nativeEvent: { actionName: 'expand' } });
  expect(summary.props.accessibilityState).toMatchObject({ expanded: true });
  expect(summary.props.accessibilityActions).toEqual([{ name: 'collapse' }]);
  expect(screen.getByText(body)).toBeOnTheScreen();
  await fireEvent(summary, 'accessibilityAction', { nativeEvent: { actionName: 'collapse' } });
  await fireEvent(summary, 'accessibilityAction', { nativeEvent: { actionName: 'collapse' } });
  expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
  expect(screen.queryByText(body)).toBeNull();
  await fireEvent.press(summary);
  expect(summary.props.accessibilityState).toMatchObject({ expanded: true });
});

it('honours explicit closure on the same reasoning instance after an uncontrolled activation', async () => {
  const onKiToggle = jest.fn();
  const view = await renderThemed(
    <KiReasoning onKiToggle={onKiToggle}>
      <Text>Body</Text>
    </KiReasoning>,
    options,
  );
  const summary = screen.getByRole('button', { name: 'Thinking…' });
  await fireEvent.press(summary);
  expect(screen.getByText('Body')).toBeOnTheScreen();
  await view.rerender(
    themed(
      <KiReasoning open={false} onKiToggle={onKiToggle}>
        <Text>Body</Text>
      </KiReasoning>,
      options,
    ),
  );
  expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
  expect(screen.queryByText('Body')).toBeNull();
  expect(onKiToggle.mock.calls).toEqual([[{ open: true }]]);
});

it('honours explicit closure on the same sources instance after an uncontrolled activation', async () => {
  const item = <KiSource sourceTitle="Study" href="/study" />;
  const view = await renderThemed(<KiSources>{item}</KiSources>, options);
  const summary = screen.getByRole('button', { name: '1 source' });
  await fireEvent.press(summary);
  expect(screen.getByRole('link', { name: 'Study' })).toBeOnTheScreen();
  await view.rerender(themed(<KiSources open={false}>{item}</KiSources>, options));
  expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
  expect(screen.queryByRole('link')).toBeNull();
});

it('reports each reasoning transition after the summary and body commit', async () => {
  const observed = jest.fn();
  await renderThemed(
    <KiReasoning
      onKiToggle={(detail) => {
        observed(
          detail,
          screen.getByRole('button', { name: 'Thinking…' }).props.accessibilityState,
          !!screen.queryByText('Body'),
        );
      }}
    >
      <Text>Body</Text>
    </KiReasoning>,
    options,
  );
  const summary = screen.getByRole('button', { name: 'Thinking…' });
  await fireEvent.press(summary);
  await fireEvent.press(summary);
  expect(observed.mock.calls).toEqual([
    [{ open: true }, { expanded: true }, true],
    [{ open: false }, { expanded: false }, false],
  ]);
});
