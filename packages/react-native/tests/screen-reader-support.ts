import { jest } from '@jest/globals';
import { AccessibilityInfo, View } from 'react-native';

const { prototype: viewPrototype } = View as unknown as { prototype: object };

export function mockScreenReaderTarget(
  label: string,
  prototype: object = viewPrototype,
): {
  focus: jest.SpiedFunction<(tag: number) => void>;
  nativeTag: number;
  restore: () => void;
} {
  const nativeTag = 481;
  const previous = Object.getOwnPropertyDescriptor(prototype, 'canonical');
  Object.defineProperty(prototype, 'canonical', {
    configurable: true,
    get(this: { props: { accessibilityLabel?: string } }) {
      return this.props.accessibilityLabel === label ? { nativeTag } : undefined;
    },
  });
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  return {
    focus,
    nativeTag,
    restore: () => {
      if (previous) Object.defineProperty(prototype, 'canonical', previous);
      else Reflect.deleteProperty(prototype, 'canonical');
    },
  };
}
