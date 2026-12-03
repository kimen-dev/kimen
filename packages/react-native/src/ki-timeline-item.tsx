import {
  formatTimelineDate,
  nextTimelineRefresh,
  parseTimelineDate,
} from '#kimen-shared/ki-timeline-time';
import {
  Activity,
  Children,
  Fragment,
  Suspense,
  cloneElement,
  isValidElement,
  use,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentProps, ReactElement, ReactNode, Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { HostInstance, StyleProp, TextStyle, ViewStyle } from 'react-native';

import { Control } from './control.js';
import { useDisclosurePresentation } from './disclosure-presentation.js';
import { useForegroundClock } from './foreground-clock.js';
import { resolveKiTimelineItemProps } from './generated/ki-timeline-item.js';
import type { KiTimelineItemProps } from './generated/ki-timeline-item.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { GroupedControl } from './grouped-control.js';
import { KiIcon } from './ki-icon.js';
import { nativeContent } from './native-content.js';
import { useComponentTheme } from './theme-context.js';
import { TimelineContext } from './timeline-context.js';
import type { TimelineItemInstance } from './timeline-context.js';

export type { KiTimelineItemProps } from './generated/ki-timeline-item.js';

function readableTime(
  datetime: string,
  timestamp: number,
  now: number | undefined,
): string | undefined {
  try {
    return formatTimelineDate(datetime, timestamp, now);
  } catch {
    // Retry once without relative formatting. A rejected absolute label is empty.
    return now === undefined ? undefined : readableTime(datetime, timestamp, undefined);
  }
}

function hasSlot(value: ReactNode): boolean {
  return Array.isArray(value) ? value.some(hasSlot) : value != null && typeof value !== 'boolean';
}

const clippingViews = new WeakSet();

function visibleText(summary: HostInstance): string {
  function read(node: HostInstance['childNodes'][number]): string {
    if (node.nodeType === 3) return node.textContent;
    // Virtual text is laid out as part of its enclosing visible paragraph.
    if (node.nodeName !== 'RN:Text') {
      const host = node as typeof node &
        Pick<HostInstance, 'getBoundingClientRect' | 'measureLayout' | 'offsetParent'>;
      const { width, height } = host.getBoundingClientRect();
      // A displayed boxless host still has an offset parent in Fabric.
      if (!width && !height && !host.offsetParent) return '';
      if (clippingViews.has(host)) {
        const layout = { clipped: false };
        // Fabric synchronously measures the committed layout without transforms.
        host.measureLayout(summary, (_x, _y, layoutWidth, layoutHeight) => {
          layout.clipped = layoutWidth === 0 || layoutHeight === 0;
        });
        if (layout.clipped) return '';
      }
    }
    return Array.from(node.childNodes, read).join('');
  }
  return read(summary);
}

function useClippingHost(
  ref: Ref<HostInstance> | undefined,
  authoredStyle: StyleProp<ViewStyle | TextStyle>,
) {
  const style = StyleSheet.flatten(authoredStyle);
  const clips = style?.overflow === 'hidden' && style.display !== 'contents';
  const attach = useCallback(
    (host: HostInstance | null) => {
      if (host === null) return;
      if (clips) clippingViews.add(host);
      const release = typeof ref === 'function' ? ref(host) : undefined;
      if (ref && typeof ref !== 'function') ref.current = host;
      return () => {
        clippingViews.delete(host);
        if (typeof release === 'function') release();
        else if (typeof ref === 'function') ref(null);
        else if (ref) ref.current = null;
      };
    },
    [clips, ref],
  );
  return clips || ref ? attach : undefined;
}

function SummaryView({ ref, ...props }: ComponentProps<typeof View>): ReactElement {
  const host = useClippingHost(ref, props.style);
  return <View {...props} ref={host} />;
}

function SummaryParagraph({ ref, ...props }: ComponentProps<typeof Text>): ReactElement {
  const host = useClippingHost(ref, props.style);
  return <Text {...props} ref={host} />;
}

function isSummaryThenable(value: ReactNode): value is Extract<ReactNode, PromiseLike<unknown>> {
  return typeof value === 'object' && value !== null && 'then' in value;
}

function wrapSummaryThenables(value: ReactNode, style: TextStyle): ReactNode {
  if (Array.isArray(value))
    return value.map((child: ReactNode) => wrapSummaryThenables(child, style));
  if (isSummaryThenable(value)) {
    // Keep the synthetic key scoped to this array entry.
    return [
      <SummaryContent key="thenable" style={style}>
        {value}
      </SummaryContent>,
    ];
  }
  return value;
}

function SummaryContent({ children, style }: { children: ReactNode; style: TextStyle }): ReactNode {
  // React tracks suspension inside each branch before Children.map visits the arrays.
  const content = isSummaryThenable(children) ? use(children) : children;
  return Children.map(wrapSummaryThenables(content, style), (child) => {
    if (!isValidElement<ComponentProps<typeof View> & { fallback?: ReactNode }>(child)) {
      return nativeContent(child, style);
    }
    if (child.type === Text) {
      return (
        <SummaryParagraph
          {...(child.props as ComponentProps<typeof Text>)}
          key={child.key ?? undefined}
          style={[style, child.props.style]}
        />
      );
    }
    if (child.type === Suspense) {
      // Normalize both slots inside the boundary, where React can suspend or reveal them.
      return cloneElement(child, {
        children: <SummaryContent style={style}>{child.props.children}</SummaryContent>,
        fallback: <SummaryContent style={style}>{child.props.fallback}</SummaryContent>,
      });
    }
    if (child.type === Activity || child.type === Fragment || child.type === View) {
      const content = <SummaryContent style={style}>{child.props.children}</SummaryContent>;
      return child.type === View ? (
        <SummaryView {...child.props} key={child.key ?? undefined}>
          {content}
        </SummaryView>
      ) : (
        cloneElement(child, { children: content })
      );
    }
    return child;
  });
}

/** Presents a dated timeline entry with an optional details disclosure. */
export function KiTimelineItem(props: KiTimelineItemProps): ReactElement {
  const { datetime, tone, iconName, start, children, details, detailsLabel } =
    resolveKiTimelineItemProps(props);
  const { tokens, direction, typography, increasedContrast, boldText } =
    useComponentTheme('ki-timeline');
  const timeline = use(TimelineContext);
  const register = timeline?.register;
  const summary = useRef<HostInstance>(null);
  const row: TimelineItemInstance = useRef({
    y: undefined,
    announced: false,
    summary: () => (summary.current ? visibleText(summary.current) : ''),
  });
  useLayoutEffect(() => register?.(row), [register]);

  const connect = timeline && timeline.last !== row;
  const [expanded, setExpanded] = useState(false);
  const disclosure = useDisclosurePresentation(expanded, setExpanded);
  const timestamp = parseTimelineDate(datetime);
  const nextDelay = useCallback(
    (now: number) =>
      timestamp === undefined ? undefined : nextTimelineRefresh(datetime ?? '', timestamp, now),
    [datetime, timestamp],
  );
  const relative = typeof Intl.RelativeTimeFormat === 'function';
  const now = useForegroundClock(relative && timestamp !== undefined, nextDelay);
  const timeLabel =
    datetime && timestamp !== undefined
      ? readableTime(datetime, timestamp, relative ? now : undefined)
      : undefined;
  const toneFill = tone === 'neutral' ? undefined : tokens[`ki-timeline-dot-${tone}-bg`];
  const fill = toneFill ?? tokens['ki-timeline-dot-bg'];
  const toneInk = tone === 'neutral' ? undefined : tokens[`ki-timeline-dot-${tone}-fg`];
  const ink = toneInk ?? tokens['ki-timeline-dot-fg'];
  const marker = tokens['ki-timeline-dot-size'];
  const radius = tokens['ki-timeline-dot-radius'];
  const line = tokens['ki-timeline-line-width'];
  const dot = tokens['ki-layout-spacing-md'];
  const gap = tokens['ki-timeline-gap'];
  const zero = tokens['ki-layout-spacing-zero'];
  const contentStyle = {
    ...typography['body-1'],
    color: tokens['ki-timeline-item-fg'],
    fontWeight:
      tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-normal'],
  };
  const hasDetails = hasSlot(details);
  const hasStart = hasSlot(start);
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- Blank labels use the contract default.
  const detailName = detailsLabel?.trim() || resolveKiTimelineItemProps({}).detailsLabel;
  return (
    <View
      role="listitem"
      onLayout={
        timeline
          ? ({ nativeEvent }) => {
              timeline.place(row, nativeEvent.layout.y);
            }
          : undefined
      }
      style={{ direction, flexDirection: 'row', gap }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ width: marker }}
      >
        {connect && (
          <View
            style={{
              position: 'absolute',
              top: marker / 2,
              bottom: zero,
              start: (marker - line) / 2,
              borderStartWidth: line,
              borderStartColor: tokens['ki-timeline-line'],
            }}
          />
        )}
        <View
          style={{
            width: marker,
            height: marker,
            borderRadius: radius,
            backgroundColor: fill,
            borderWidth: increasedContrast ? line : zero,
            borderColor: ink,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {hasStart ? (
            nativeContent(start, contentStyle)
          ) : iconName ? (
            <GlyphPresentationContext.Provider
              value={{ size: tokens['ki-timeline-dot-icon-size'], color: ink }}
            >
              <KiIcon name={iconName} />
            </GlyphPresentationContext.Provider>
          ) : (
            toneFill !== undefined && (
              <View
                style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: ink }}
              />
            )
          )}
        </View>
      </View>
      <View
        style={{
          flex: 1,
          gap: tokens['ki-layout-spacing-xs'],
          paddingBottom: connect ? gap : undefined,
        }}
      >
        {hasSlot(children) && (
          <View ref={summary}>
            <SummaryContent style={contentStyle}>{children}</SummaryContent>
          </View>
        )}
        {timeLabel && (
          <Text
            style={{
              ...typography['caption-2'],
              color: tokens['ki-timeline-time-fg'],
              backgroundColor: tokens['ki-timeline-time-bg'],
            }}
          >
            {timeLabel}
          </Text>
        )}
        {hasDetails && (
          <GroupedControl.Provider value={disclosure}>
            <Control
              label={detailName}
              role="button"
              variant="quaternary"
              tone="neutral"
              size="sm"
              state={{ expanded }}
              onActivate={() => {
                setExpanded((open) => !open);
              }}
            >
              {(color) => (
                <Text style={{ ...contentStyle, color, flexShrink: 1 }}>{detailName}</Text>
              )}
            </Control>
          </GroupedControl.Provider>
        )}
        {hasDetails && expanded && nativeContent(details, contentStyle)}
      </View>
    </View>
  );
}
