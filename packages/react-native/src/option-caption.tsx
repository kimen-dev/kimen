import { useLayoutEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import type { HostInstance, TextProps } from 'react-native';

export function OptionCaption({ fallback, children, ...props }: TextProps & { fallback: string }) {
  // A trailing word joiner keeps iOS from substituting a measured I.
  const wordJoiner = '\u2060';
  const source = useRef<HostInstance>(null);
  const [empty, setEmpty] = useState(true);
  function readCaption() {
    const text = source.current?.textContent;
    if (text !== undefined) setEmpty(text.slice(0, -1).trim() === '');
  }
  useLayoutEffect(readCaption);

  return (
    <>
      <Text
        {...props}
        ref={source}
        style={[props.style, empty && { position: 'absolute' }]}
        onTextLayout={readCaption}
      >
        {children}
        {wordJoiner}
      </Text>
      {empty && <Text {...props}>{fallback}</Text>}
    </>
  );
}
