import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, expect, it, jest } from '@jest/globals';
import { KiTimeline } from '@kimen/react-native/ki-timeline';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { act } from '@testing-library/react-native';
import { createElement } from 'react';
import type { ReactNode, ReactPortal } from 'react';
import { Modal, Text, View } from 'react-native';
import { createRoot } from 'test-renderer';
import { dataView, renderData } from './data-support.js';
import { announce } from './support.js';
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
jest.mock('react-native/react-private-interface', () => {
  const native = jest.requireActual<object>('react-native/react-private-interface');
  return Object.create(native, {
    fabricUIManager: { value: { registerEventHandler: () => undefined } },
  });
});

const results: Record<string, { press: readonly string[] }> = {};

it.each(['host', 'modal', 'portal'] as const)(
  'compares Timeline speech through a %s',
  async (surface) => {
    jest.useFakeTimers();
    const root = createRoot({ textComponentTypes: ['Text'] });
    const fabric = jest.requireActual<{
      createPortal: (content: ReactNode, container: object) => ReactPortal;
    }>('react-native/Libraries/Renderer/implementations/ReactFabric-dev');
    const target = Reflect.get(root.container, 'instance') as object;
    const spoken = announce();

    const feed = (arrived: boolean) => {
      const timeline = (
        <KiTimeline>
          <KiTimelineItem key="initial">Initial review</KiTimelineItem>
          {arrived && (
            <KiTimelineItem key="release">
              {createElement(
                'CustomTimelineHost',
                {},
                <View style={{ display: 'none' }}>
                  <Text>Hidden draft</Text>
                </View>,
                <Text>
                  Re<Text>lease</Text> shipped
                </Text>,
                <Text>Review next</Text>,
              )}
            </KiTimelineItem>
          )}
        </KiTimeline>
      );
      if (surface === 'portal') return <>{fabric.createPortal(timeline, target)}</>;
      if (surface === 'modal') return <Modal>{timeline}</Modal>;
      return <View>{timeline}</View>;
    };
    try {
      const mounted = await renderData(feed(false), [timeline]);
      if (surface === 'portal') expect(root.container.children.length).toBeGreaterThan(0);
      await mounted.rerender(dataView(feed(true), [timeline]));
      await act(() => {
        jest.advanceTimersByTime(2000);
      });
      results[`Timeline update through a ${surface}`] = {
        press: spoken.mock.calls.map(([text]) => text),
      };
      await mounted.unmount();
    } finally {
      await act(() => {
        root.unmount();
      });
      jest.useRealTimers();
    }
  },
);

afterAll(() => {
  if (process.env.KIMEN_NATIVE_PARITY_CAPTURE) {
    writeFileSync(
      join(process.env.KIMEN_NATIVE_PARITY_CAPTURE, 'timeline.json'),
      JSON.stringify(results),
    );
  }
});
