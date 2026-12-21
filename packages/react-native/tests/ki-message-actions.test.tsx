// @native:ki-message
// @spec:131-message-actions
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiMessage } from '@kimen/react-native/ki-message';
import type { KiMessageProps } from '@kimen/react-native/ki-message';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, I18nManager, Text } from 'react-native';
import { messageGroups } from './message-support.js';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { action } from './overlay-support.js';
import { announce, state, styles, first, svgStrokeColor } from './support.js';

const ratingActions = [
  { kind: 'good', label: 'Good response' },
  { kind: 'bad', label: 'Bad response' },
] as const;
const rating = (label: string) => screen.getByRole('togglebutton', { name: label });

it('S1 S2 S6 S7 S8 shows the latest controls and exposes an earlier toolbar on activation', async () => {
  await renderNavigation(
    <KiConversation>
      <KiMessage actionsLabel="Earlier" messageActions={ratingActions} branchCount={3}>
        First reply
      </KiMessage>
      <KiMessage
        actionsLabel="Latest"
        messageActions={[{ kind: 'regenerate', label: 'Regenerate' }]}
      >
        Second reply
      </KiMessage>
      <KiMessage messageRole="user" actions={<Text>Custom control</Text>}>
        Thanks
      </KiMessage>
    </KiConversation>,
    messageGroups,
  );
  expect(action('Regenerate')).toBeOnTheScreen();
  expect(screen.queryByRole('togglebutton', { name: 'Good response' })).toBeNull();
  expect(screen.getByText('Custom control')).toBeOnTheScreen();
  await fireEvent.press(action('Show reply actions'));
  expect(rating('Good response')).toBeOnTheScreen();
  expect(action('Previous response')).toBeOnTheScreen();
});

it('S3 S9 dispatches regenerate and rating once through accessibility activation', async () => {
  const regenerate = jest.fn();
  const authored = jest.fn();
  const feedback = jest.fn();
  await renderNavigation(
    <KiMessage
      actionsLabel="Reply actions"
      messageActions={[
        ...ratingActions,
        { kind: 'regenerate', label: 'Regenerate', onClick: authored },
      ]}
      onKiFeedback={feedback}
      onKiRegenerate={regenerate}
    >
      Build ready
    </KiMessage>,
    messageGroups,
  );
  await fireEvent(action('Regenerate'), 'accessibilityTap');
  expect(authored).toHaveBeenCalledTimes(1);
  expect(regenerate).toHaveBeenCalledTimes(1);
  await fireEvent.press(rating('Good response'));
  await fireEvent(rating('Bad response'), 'accessibilityTap');
  expect(state(rating('Good response')).checked).toBe(false);
  expect(state(rating('Bad response')).checked).toBe(true);
  expect(feedback.mock.calls).toEqual([[{ value: 'good' }], [{ value: 'bad' }]]);
});

it('S4 S5 S10 S11 requests a branch before display changes and announces the host update without moving focus', async () => {
  const branch = jest.fn();
  const spoken = announce();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const message = (index: number) => (
    <KiMessage branchIndex={index} branchCount={3} onKiBranchChange={branch}>
      Release reply
    </KiMessage>
  );
  const view = await renderNavigation(message(2), messageGroups);
  const next = action('Next response');
  await fireEvent(next, 'focus');
  await fireEvent.press(next);
  expect(branch).toHaveBeenCalledWith({ index: 3 });
  expect(screen.getByLabelText('Response 2 of 3')).toBeOnTheScreen();
  await view.rerender(navigationThemed(message(3), messageGroups));
  expect(spoken).toHaveBeenCalledWith('Response 3 of 3', { queue: true });
  expect(action('Next response')).toBe(next);
  expect(next).toHaveProp('screenReaderFocusable', true);
  expect(state(next).disabled).toBe(true);
  const previous = action('Previous response');
  expect(styles(next).backgroundColor).not.toBe(styles(previous).backgroundColor);
  const stroke = (control: typeof next) =>
    svgStrokeColor(
      first(
        control.queryAll((node) => node.type === 'RNSVGGroup' && node.props.stroke !== undefined),
      ),
    );
  expect(stroke(next)).not.toBe(stroke(previous));
  expect(focus).not.toHaveBeenCalled();
  await fireEvent(action('Next response'), 'accessibilityTap');
  expect(branch).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('kimen-message-branches')).toHaveStyle({ direction: 'rtl' });
});

it('S9 accepts controlled feedback changes silently on the same reply', async () => {
  const feedback = jest.fn();
  const message = (value: KiMessageProps['feedback']) => (
    <KiMessage
      actionsLabel="Reply actions"
      messageActions={ratingActions}
      {...{ feedback: value }}
      onKiFeedback={feedback}
    />
  );
  const view = await renderNavigation(message('good'), messageGroups);
  await view.rerender(navigationThemed(message(undefined), messageGroups));
  expect(state(rating('Good response')).checked).toBe(false);
  expect(feedback).not.toHaveBeenCalled();
});

it('S9 replaces an authored rating on activation and accepts a later host update silently', async () => {
  const feedback = jest.fn(() => {
    expect(state(rating('Good response')).checked).toBe(false);
    expect(state(rating('Bad response')).checked).toBe(true);
  });
  const reply = (value: KiMessageProps['feedback']) => (
    <KiMessage
      actionsLabel="Reply actions"
      messageActions={ratingActions}
      {...{ feedback: value }}
      onKiFeedback={feedback}
    />
  );
  const view = await renderNavigation(reply('good'), messageGroups);
  await fireEvent(rating('Bad response'), 'accessibilityTap');
  expect(feedback.mock.calls).toEqual([[{ value: 'bad' }]]);
  await view.rerender(navigationThemed(reply('good'), messageGroups));
  expect(state(rating('Bad response')).checked).toBe(true);
  await view.rerender(navigationThemed(reply('bad'), messageGroups));
  await view.rerender(navigationThemed(reply('good'), messageGroups));
  expect(state(rating('Good response')).checked).toBe(true);
  expect(state(rating('Bad response')).checked).toBe(false);
  expect(feedback).toHaveBeenCalledTimes(1);
});

it('S2 reveals an earlier reply toolbar for a pointer without activating it', async () => {
  const onKiFeedback = jest.fn();
  await renderNavigation(
    <KiConversation>
      <KiMessage actionsLabel="Earlier" messageActions={ratingActions} onKiFeedback={onKiFeedback}>
        First reply
      </KiMessage>
      <KiMessage>Latest reply</KiMessage>
    </KiConversation>,
    messageGroups,
  );
  const [earlier] = screen.getAllByTestId('kimen-message-assistant');
  expect(earlier).toBeDefined();
  if (!earlier) throw new Error('Expected the earlier reply');
  expect(screen.queryByRole('togglebutton', { name: 'Good response' })).toBeNull();
  await fireEvent(earlier, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(rating('Good response')).toBeOnTheScreen();
  expect(onKiFeedback).not.toHaveBeenCalled();
  await fireEvent(earlier, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(screen.queryByRole('togglebutton', { name: 'Good response' })).toBeNull();
  expect(action('Show reply actions')).toBeOnTheScreen();
});
