// @native:ki-reasoning
// @spec:286-react-native-ai-leaves
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Fragment, useState } from 'react';
import { Modal, Pressable, Text } from 'react-native';
import { KiCheckpoint } from '@kimen/react-native/ki-checkpoint';
import { KiReasoning } from '@kimen/react-native/ki-reasoning';
import { KiToolCall } from '@kimen/react-native/ki-tool-call';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as checkpoint } from '@kimen/react-native/theme/onmars/ki-checkpoint';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as reasoning } from '@kimen/react-native/theme/onmars/ki-reasoning';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as tool } from '@kimen/react-native/theme/onmars/ki-tool-call';
import { renderThemed } from './support.js';

const options = { groups: [button, checkpoint, icon, reasoning, spinner, tool] };

it('renders reasoning text and numbers from mixed fragments and arrays as native text', async () => {
  await renderThemed(
    <KiReasoning open>
      <>
        Notes{['Next', 42]}
        <Text>Last</Text>
      </>
    </KiReasoning>,
    options,
  );
  expect(screen.getByText('Notes')).toBeOnTheScreen();
  expect(screen.getByText('Next')).toBeOnTheScreen();
  expect(screen.getByText('42')).toBeOnTheScreen();
  expect(screen.getByText('Last')).toBeOnTheScreen();
});

it('renders mixed tool output as native text', async () => {
  await renderThemed(
    <KiToolCall
      name="read"
      open
      output={
        <>
          {['Rows', 42]}
          <Text>Complete</Text>
        </>
      }
    />,
    options,
  );
  expect(screen.getByText('Rows')).toBeOnTheScreen();
  expect(screen.getByText('42')).toBeOnTheScreen();
  expect(screen.getByText('Complete')).toBeOnTheScreen();
});

it('renders mixed checkpoint details as native text', async () => {
  await renderThemed(
    <KiCheckpoint
      label="Before edits"
      checkpointId="c42"
      restorable
      details={[
        'Changes',
        <Fragment key="file-count">
          {42}
          <Text>Files</Text>
        </Fragment>,
      ]}
    />,
    options,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Restore' }));
  expect(screen.getByText('Changes')).toBeOnTheScreen();
  expect(screen.getByText('42')).toBeOnTheScreen();
  expect(screen.getByText('Files')).toBeOnTheScreen();
});

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Increment"
      onPress={() => {
        setCount((current) => current + 1);
      }}
    >
      <Text>{count}</Text>
    </Pressable>
  );
}

it('S7 closes the details window and collapses reasoning while retaining child state', async () => {
  function Host() {
    const [open, setOpen] = useState(true);
    const [details, setDetails] = useState(false);
    function close() {
      setDetails(false);
      setOpen(false);
    }
    return (
      <KiReasoning
        open={open}
        onKiToggle={({ open: next }) => {
          setOpen(next);
        }}
      >
        <Counter />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setDetails(true);
          }}
        >
          <Text>Show details</Text>
        </Pressable>
        <Modal visible={open && details} onRequestClose={close} testID="reasoning-modal">
          <Pressable accessibilityRole="button" onPress={close}>
            <Text>Close details</Text>
          </Pressable>
        </Modal>
      </KiReasoning>
    );
  }
  await renderThemed(<Host />, options);
  const summary = screen.getByRole('button', { name: 'Thinking…' });
  await fireEvent.press(screen.getByRole('button', { name: 'Increment' }));
  expect(screen.getByText('1')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Show details' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Close details' }));
  expect(screen.queryByTestId('reasoning-modal', { includeHiddenElements: true })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Increment' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Thinking…', expanded: false })).toBeOnTheScreen();
  await fireEvent.press(summary);
  expect(screen.getByText('1')).toBeVisible();
  expect(screen.queryByTestId('reasoning-modal', { includeHiddenElements: true })).toBeNull();
});
