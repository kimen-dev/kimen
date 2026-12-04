import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  Suspense,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import type { ReactNode, RefObject } from 'react';
import { Text, View } from 'react-native';
import type { HostInstance, TextStyle, ViewProps } from 'react-native';

import { isAccessibilitySubtreeHidden } from './accessibility-visibility.js';
import { isTranscriptContainer, transcriptText } from './conversation-content.js';
import { ConversationBodySpeech, ConversationTranscript } from './conversation-context.js';
import { committedFeedbackText } from './feedback-announcement.js';
import { nativeContent } from './native-content.js';

function PendingBody({ children }: { children: ReactNode }): ReactNode {
  const body = use(ConversationBodySpeech);
  useLayoutEffect(() => body?.hold(), [body]);
  return children;
}

function QuietBody({ children, inline }: { children: ReactNode; inline: boolean }) {
  const body = use(ConversationBodySpeech);
  const host = useRef<HostInstance>(null);
  useLayoutEffect(() => (host.current ? body?.describe(host.current, '') : undefined), [body]);
  return inline ? (
    <Text ref={host}>{children}</Text>
  ) : (
    <View ref={host} style={{ display: 'contents' }}>
      {children}
    </View>
  );
}

function SpeechContent({
  children,
  style,
  inline = false,
}: {
  children: ReactNode;
  style?: TextStyle | undefined;
  inline?: boolean;
}): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<ViewProps & { fallback?: ReactNode }>(child))
      return inline ? child : nativeContent(child, style);
    if (isAccessibilitySubtreeHidden(child.props))
      return <QuietBody inline={inline}>{child}</QuietBody>;
    if (child.type === Suspense) {
      return cloneElement(child, {
        children: (
          <SpeechContent style={style} inline={inline}>
            {child.props.children}
          </SpeechContent>
        ),
        fallback: (
          <PendingBody>
            <SpeechContent style={style} inline={inline}>
              {child.props.fallback}
            </SpeechContent>
          </PendingBody>
        ),
      });
    }
    if (
      child.type === Fragment ||
      (isTranscriptContainer(child.type) && typeof child.props.children !== 'function')
    ) {
      return cloneElement(
        child,
        undefined,
        <SpeechContent
          style={style}
          inline={child.type === Text || (child.type === Fragment && inline)}
        >
          {child.props.children}
        </SpeechContent>,
      );
    }
    return child;
  });
}

export function useConversationBody(
  children: ReactNode,
  style: TextStyle,
): {
  host: RefObject<HostInstance | null> | undefined;
  changed: (() => void) | undefined;
  content: ReactNode;
} {
  const transcript = use(ConversationTranscript);
  const speech = transcript?.speech;
  const key = transcript?.key;
  const host = useRef<HostInstance>(null);
  const body = useMemo(() => {
    let waiting = 0;
    const descriptions = new WeakMap<object, string>();
    return {
      hold() {
        waiting += 1;
        return () => {
          waiting -= 1;
          speech?.changed();
        };
      },
      describe(node: HostInstance, text: string) {
        descriptions.set(node, text);
        speech?.changed();
        return () => {
          descriptions.delete(node);
        };
      },
      read(content: ReactNode): string | undefined {
        if (waiting) return undefined;
        const node = host.current;
        if (typeof node?.getBoundingClientRect !== 'function') return transcriptText(content);
        return committedFeedbackText(node, undefined, descriptions).replace(/\s+/gu, ' ').trim();
      },
    };
  }, [speech]);
  useLayoutEffect(
    () => (key === undefined ? undefined : speech?.register(key, () => body.read(children))),
    [speech, key, body, children],
  );
  return {
    host: speech ? host : undefined,
    changed: speech?.changed,
    content: speech ? (
      <ConversationBodySpeech.Provider value={body}>
        <SpeechContent style={style}>{children}</SpeechContent>
      </ConversationBodySpeech.Provider>
    ) : (
      nativeContent(children, style)
    ),
  };
}
