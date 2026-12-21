// @native:ki-alert
// @native:ki-toast
// @native:ki-empty-state
// @spec:011-ki-alert
// @spec:049-ki-toast
// @spec:087-ki-empty-state
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Platform, Pressable, Text, View } from 'react-native';
import { KiAlert } from '@kimen/react-native/ki-alert';
import { KiToast } from '@kimen/react-native/ki-toast';
import { KiEmptyState } from '@kimen/react-native/ki-empty-state';
import { overlayTests, queuedSpeech, spoken } from './overlay-support.js';
import type * as MockNativeHost from './timeline-host-mock.js';

jest.mock('react-native/Libraries/Text/Text', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('Text'),
}));
jest.mock('react-native/Libraries/Components/View/View', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('View'),
}));

const { renderOverlay, overlayTheme } = overlayTests('ki-alert', 'ki-toast', 'ki-empty-state');
function Recovery({ message }: { message: string }) {
  return (
    <View>
      <Text>{message}</Text>
    </View>
  );
}
const button = <Pressable accessibilityRole="button" accessibilityLabel="Retry" />;

it('S9 S10 includes a committed nested alert message, excluding response controls', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const speech = spoken();
  const view = await renderOverlay(
    <KiAlert tone="danger" heading="Payment failed" actions={button}>
      <Recovery message="Try another card" />
    </KiAlert>,
  );
  expect(screen.getByRole('alert', { name: 'Payment failed Try another card' })).toBeVisible();
  expect(speech.mock.calls).toEqual([['Payment failed Try another card']]);
  await view.rerender(
    overlayTheme(
      <KiAlert tone="danger" heading="Payment failed" actions={button}>
        <Recovery message="Check your address" />
      </KiAlert>,
    ),
  );
  expect(screen.getByRole('alert', { name: 'Payment failed Check your address' })).toBeVisible();
  expect(speech).toHaveBeenLastCalledWith('Payment failed Check your address');
});

it('S27 S28 S29 includes committed toast advice, excluding action and dismiss', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const speech = spoken();
  await renderOverlay(
    <KiToast tone="danger" heading="Upload failed" action={button}>
      <View>
        <Text>Try a smaller file</Text>
      </View>
    </KiToast>,
  );
  expect(screen.getByRole('alert', { name: 'Upload failed Try a smaller file' })).toBeVisible();
  expect(speech.mock.calls).toEqual([['Upload failed Try a smaller file']]);
});

it('S5 announces the committed empty-state description without the action', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const speech = queuedSpeech();
  await renderOverlay(
    <KiEmptyState announce heading="No results" actions={button}>
      <Recovery message="Change your filters" />
    </KiEmptyState>,
  );
  expect(speech.mock.calls).toEqual([['No results Change your filters', { queue: true }]]);
});

it.each(['alert', 'toast'] as const)(
  'preserves adjacent text runs and authored elements in the %s message',
  async (kind) => {
    const body = (
      <>
        Archive Report now?
        <Pressable accessibilityRole="button" accessibilityLabel="Keep draft">
          <Text>Keep draft</Text>
        </Pressable>
        Items remaining: {2}
      </>
    );
    await renderOverlay(
      kind === 'alert' ? <KiAlert>{body}</KiAlert> : <KiToast duration={0}>{body}</KiToast>,
    );
    expect(screen.getByText('Archive Report now?')).toBeOnTheScreen();
    expect(screen.getByText('Items remaining: 2')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Keep draft' })).toBeOnTheScreen();
  },
);
