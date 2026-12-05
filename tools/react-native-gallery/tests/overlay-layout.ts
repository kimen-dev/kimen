import { jest } from '@jest/globals';
import { act, fireEvent, within } from '@testing-library/react-native';
import { View } from 'react-native';
import type { TestInstance } from 'test-renderer';

export function measureOverlays() {
  const views = View as unknown as {
    prototype: {
      measureInWindow: (measure: (x: number, y: number, w: number, h: number) => void) => void;
    };
  };
  jest.spyOn(views.prototype, 'measureInWindow').mockImplementation((measure) => {
    measure(16, 32, 320, 600);
  });
}

export async function layoutOverlay(example: TestInstance) {
  const measuring = example.queryAll(({ props }) => typeof props['onLayout'] === 'function');
  for (const host of measuring) {
    await fireEvent(host, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 260, height: 180 } },
      persist: jest.fn(),
    });
  }
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
}

export async function scrollTranscript(example: TestInstance, end: boolean) {
  const viewport = within(example).getByTestId('kimen-conversation-viewport');
  await fireEvent(viewport, 'contentSizeChange', 300, 400);
  await fireEvent.scroll(viewport, {
    nativeEvent: {
      contentOffset: { x: 0, y: end ? 220 : 40 },
      contentSize: { width: 300, height: 400 },
      layoutMeasurement: { width: 300, height: 180 },
    },
  });
}
