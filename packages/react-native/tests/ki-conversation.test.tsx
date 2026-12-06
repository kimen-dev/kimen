// @native:ki-conversation
// @spec:115-ki-conversation
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, FlatList, StyleSheet, View } from 'react-native';
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { tokens as conversation } from '@kimen/react-native/theme/onmars/ki-conversation';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { renderNavigation } from './navigation-support.js';
import { action, layout } from './overlay-support.js';

const viewport = () => screen.getByTestId('kimen-conversation-viewport');

function mockTranscriptFocus() {
  const nativeTag = 481;
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest.spyOn(native, 'findNodeHandle', 'get').mockReturnValue((target: unknown) => {
    const node = target as
      | { props?: { role?: string; accessibilityRole?: string; accessibilityLabel?: string } }
      | undefined;
    const entry = node?.props;
    return entry?.accessibilityLabel === 'Conversation' &&
      (entry.role === 'log' || entry.accessibilityRole === 'text')
      ? nativeTag
      : null;
  });
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const hardware = jest
    .spyOn((View as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  return { focus, hardware, nativeTag };
}

const scroll = (offset: number, height: number) => ({
  nativeEvent: {
    contentOffset: { x: 0, y: offset },
    contentSize: { width: 300, height },
    layoutMeasurement: { width: 300, height: 100 },
  },
});

it('S3 S4 S5 S7 follows growth until the reader scrolls back and resumes at the end', async () => {
  const follow = jest.spyOn(FlatList.prototype, 'scrollToEnd');
  await renderNavigation(<KiConversation stickToBottom>First reply</KiConversation>, [
    conversation,
    button,
  ]);
  await fireEvent(viewport(), 'layout', layout(300, 100));
  await fireEvent(viewport(), 'contentSizeChange', 300, 200);
  expect(follow).toHaveBeenLastCalledWith({ animated: false });
  await fireEvent.scroll(viewport(), scroll(100, 200));
  await fireEvent(viewport(), 'contentSizeChange', 300, 240);
  expect(follow).toHaveBeenLastCalledWith({ animated: false });
  await fireEvent.scroll(viewport(), scroll(40, 240));
  follow.mockClear();
  await fireEvent(viewport(), 'contentSizeChange', 300, 280);
  expect(follow).not.toHaveBeenCalled();
  expect(action('Jump to latest')).toBeOnTheScreen();
  await fireEvent.scroll(viewport(), scroll(180, 280));
  expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
  await fireEvent(viewport(), 'contentSizeChange', 300, 300);
  expect(follow).toHaveBeenCalledTimes(1);
});

it('S6 S9 keeps a passive transcript name and no jump action when following is disabled', async () => {
  const follow = jest.spyOn(FlatList.prototype, 'scrollToEnd').mockClear();
  await renderNavigation(<KiConversation label="Project chat">Release details</KiConversation>, [
    conversation,
    button,
  ]);
  await fireEvent(viewport(), 'layout', layout(300, 100));
  await fireEvent.scroll(viewport(), scroll(40, 200));
  await fireEvent(viewport(), 'contentSizeChange', 300, 300);
  expect(screen.getByLabelText('Project chat')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
  expect(follow).not.toHaveBeenCalled();
});

it('S8 S15 S16 S17 S19 floats a themed touch target and keeps it through the scroll', async () => {
  const target = mockTranscriptFocus();

  const follow = jest.spyOn(FlatList.prototype, 'scrollToEnd');
  await renderNavigation(
    <KiConversation stickToBottom>First reply</KiConversation>,
    [conversation, button],
    { tokens: { 'ki-conversation-jump-offset': 24 } },
  );
  await fireEvent(viewport(), 'layout', layout(300, 100));
  await fireEvent(viewport(), 'contentSizeChange', 300, 200);
  await fireEvent.scroll(viewport(), scroll(40, 200));
  const jump = action('Jump to latest');
  expect(StyleSheet.flatten(jump.props.style)).toMatchObject({ minHeight: 44, minWidth: 44 });
  expect(screen.getByTestId('kimen-conversation-jump')).toHaveStyle({ bottom: 24 });
  await fireEvent(jump, 'accessibilityTap');
  expect(follow).toHaveBeenLastCalledWith({ animated: true });
  await fireEvent.scroll(viewport(), scroll(60, 200));
  expect(jump).toBeOnTheScreen();
  expect(target.focus).not.toHaveBeenCalled();
  await fireEvent.scroll(viewport(), scroll(100, 200));
  expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
  expect(target.focus.mock.calls).toEqual([[target.nativeTag]]);
  expect(target.hardware).not.toHaveBeenCalled();
});

it('S18 jumps without animation under reduced motion', async () => {
  const target = mockTranscriptFocus();

  const follow = jest.spyOn(FlatList.prototype, 'scrollToEnd').mockClear();
  const motion = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await renderNavigation(<KiConversation stickToBottom>First reply</KiConversation>, [
    conversation,
    button,
  ]);
  motion.mockRestore();
  await fireEvent(viewport(), 'layout', layout(300, 100));
  await fireEvent(viewport(), 'contentSizeChange', 300, 200);
  await fireEvent.scroll(viewport(), scroll(40, 200));
  await fireEvent.press(action('Jump to latest'));
  expect(follow).toHaveBeenLastCalledWith({ animated: false });
  expect(screen.queryByRole('button', { name: 'Jump to latest' })).toBeNull();
  expect(target.focus.mock.calls).toEqual([[target.nativeTag]]);
  expect(target.hardware).not.toHaveBeenCalled();
});

it('S5 suspends following before the first drag scroll event and resumes at the end', async () => {
  const follow = jest.spyOn(FlatList.prototype, 'scrollToEnd');
  await renderNavigation(<KiConversation stickToBottom>First reply</KiConversation>, [
    conversation,
    button,
  ]);
  await fireEvent(viewport(), 'layout', layout(300, 100));
  await fireEvent(viewport(), 'contentSizeChange', 300, 200);
  await fireEvent.scroll(viewport(), scroll(100, 200));
  await fireEvent(viewport(), 'scrollBeginDrag', scroll(100, 200));
  follow.mockClear();
  await fireEvent(viewport(), 'contentSizeChange', 300, 240);
  expect(follow).not.toHaveBeenCalled();
  await fireEvent.scroll(viewport(), scroll(80, 240));
  expect(action('Jump to latest')).toBeOnTheScreen();
  await fireEvent(viewport(), 'scrollEndDrag', scroll(80, 240));
  await fireEvent.scroll(viewport(), scroll(140, 240));
  await fireEvent(viewport(), 'contentSizeChange', 300, 280);
  expect(follow.mock.calls).toEqual([[{ animated: false }]]);
});
