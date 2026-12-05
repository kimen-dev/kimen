import { useState } from 'react';
import { Text } from 'react-native';
import type { TextProps } from 'react-native';

export function OptionCaption({ fallback, children, ...props }: TextProps & { fallback: string }) {
  const [empty, setEmpty] = useState(false);
  // The host can render a caption without authored text in its JSX props.
  return (
    <>
      <Text
        {...props}
        onTextLayout={({ nativeEvent }) => {
          setEmpty(nativeEvent.lines.every(({ text }) => text.trim() === ''));
        }}
      >
        {children}
      </Text>
      {empty && <Text {...props}>{fallback}</Text>}
    </>
  );
}
