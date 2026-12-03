import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';

function* slotNodes(children: ReactNode, path = ''): Iterable<[string, ReactNode]> {
  for (const [index, child] of Children.toArray(children).entries()) {
    const key = `${path}/${isValidElement(child) ? (child.key ?? String(index)) : String(index)}`;
    if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) {
      yield* slotNodes(child.props.children, key);
    } else {
      yield [key, child];
    }
  }
}

/** Preserves authored views and wraps consecutive translated text in one native Text. */
export function textSegments(children: ReactNode, style: StyleProp<TextStyle>): ReactNode[] {
  const segments: ReactNode[] = [];
  let text = '';
  let textKey = '';
  function flush() {
    if (text)
      segments.push(
        <Text key={textKey} style={style}>
          {text}
        </Text>,
      );
    text = '';
  }
  for (const [key, child] of slotNodes(children)) {
    if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') {
      if (!text) textKey = key;
      text += String(child);
    } else {
      flush();
      segments.push(<Fragment key={key}>{child}</Fragment>);
    }
  }
  flush();
  return segments;
}
