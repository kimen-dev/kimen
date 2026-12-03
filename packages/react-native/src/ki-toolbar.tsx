import '#kimen-glyph/ellipsis';

import { hasToolbarCompanion } from '#kimen-shared/ki-toolbar-layout';
import { toolbarScrollState } from '#kimen-shared/ki-toolbar-scroll';
import { rovingFocusIndex } from '#kimen-shared/roving-focus';
import type { NavigationIntent } from '#kimen-shared/keyboard-intent';
import { isValidElement, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { DecorativeGlyph } from './decorative-glyph.js';
import { formInk } from './form-contrast.js';
import type { KiToolbarProps } from './generated/ki-toolbar.js';
import { resolveKiToolbarProps } from './generated/ki-toolbar.js';
import { GroupedControl } from './grouped-control.js';
import { isMarkedInteractive } from './interactive-mark.js';
import { KiMenu } from './ki-menu.js';
import { KiMenuItem } from './ki-menu-item.js';
import { MenuAnchor, menuAnchorAction } from './menu-anchor.js';
import { MenuHostChecked } from './menu-selection.js';
import { NavigationName, disabledAndroidFocus } from './navigation-accessibility.js';
import { OverlayContent } from './overlay-content.js';
import { useOverlayMotion } from './overlay-motion.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';
import { ToolbarControl } from './toolbar-control.js';
import type { ToolbarControlSnapshot } from './toolbar-control.js';
import { toolbarVisibleCount } from './toolbar-layout.js';

export type { KiToolbarProps } from './generated/ki-toolbar.js';

interface ActionProps {
  readonly children?: ReactNode;
  readonly disabled?: boolean;
  readonly loading?: boolean;
}

interface MeasuredItem {
  readonly identity: string;
  readonly width: number;
  readonly action?:
    | {
        readonly label: string;
        readonly disabled: boolean;
        readonly checked: boolean | undefined;
        readonly activate: () => void;
      }
    | undefined;
}

function isToolbarAction(node: ReactNode): node is ReactElement<ActionProps> {
  return isValidElement(node) && typeof node.type === 'function' && isMarkedInteractive(node.type);
}

function ToolbarItem({
  node,
  order,
  hidden,
  report,
  onFocus,
}: {
  node: ReactNode;
  order: number;
  hidden: boolean;
  report: (order: number, item: MeasuredItem) => () => void;
  onFocus: (identity: string, value: boolean) => void;
}) {
  const { tokens } = useComponentTheme();
  const identity = useId();
  const activation = useRef<(() => void) | null>(null);
  const [width, setWidth] = useState<number>();
  const [control, publishControl] = useState<ToolbarControlSnapshot>();
  const [layoutText, setLayoutText] = useState<{ source: ReactNode; label: string }>();
  const props = isToolbarAction(node) ? node.props : undefined;
  const disabled = props?.disabled === true || props?.loading === true;
  const content = props?.children;
  // A scalar is rendered directly by KiButton. Composed labels are confirmed by the native Text.
  const text =
    typeof content === 'string' || typeof content === 'number'
      ? String(content)
      : layoutText && layoutText.source === content
        ? layoutText.label
        : undefined;
  const explicit = control?.label?.trim();
  const label = (explicit === '' ? undefined : explicit) ?? text?.trim();
  const ready = control !== undefined;
  const selected = typeof control?.checked === 'boolean' ? control.checked : undefined;
  useLayoutEffect(() => {
    if (width === undefined) return;
    return report(order, {
      identity,
      width,
      action:
        ready && label
          ? {
              label,
              disabled,
              checked: selected,
              activate: () => {
                activation.current?.();
              },
            }
          : undefined,
    });
  }, [order, report, identity, width, ready, label, disabled, selected]);
  useLayoutEffect(() => {
    if (!hidden)
      return () => {
        onFocus(identity, false);
      };
  }, [hidden, identity, onFocus]);

  return (
    <View
      testID="kimen-toolbar-item"
      pointerEvents={hidden ? 'none' : undefined}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : undefined}
      style={
        hidden
          ? {
              position: 'absolute',
              start: tokens['ki-layout-spacing-zero'],
              opacity: tokens['ki-layout-spacing-zero'],
            }
          : undefined
      }
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
      }}
    >
      <GroupedControl.Provider
        value={
          props
            ? {
                onTextLayout: ({ nativeEvent: { lines } }) => {
                  const label = lines.map(({ text }) => text.trim()).join(' ');
                  setLayoutText((previous) =>
                    previous?.source === content && previous?.label === label
                      ? previous
                      : { source: content, label },
                  );
                },
                decorate: (control, state) => (
                  <ToolbarControl
                    control={control}
                    state={state}
                    activation={activation}
                    publishControl={publishControl}
                    updateFocus={(focused) => {
                      onFocus(identity, focused);
                    }}
                  />
                ),
                host: hidden
                  ? {
                      accessible: false,
                      focusable: false,
                      importantForAccessibility: 'no-hide-descendants',
                    }
                  : disabledAndroidFocus(props.disabled === true),
              }
            : null
        }
      >
        {node}
      </GroupedControl.Provider>
    </View>
  );
}

export function KiToolbar(props: KiToolbarProps) {
  const {
    children,
    closeLabel,
    fab,
    hideOnScroll,
    label,
    orientation,
    overflowLabel,
    safeAreaInsets,
    scrollExtent,
    scrollOffset,
    tone,
    variant,
  } = resolveKiToolbarProps(props);
  const { tokens, direction, reducedMotion } = useComponentTheme('ki-toolbar');
  const docked = variant === 'docked';
  const floating = variant === 'floating';
  const vertical = !docked && orientation === 'vertical';
  const companion = hasToolbarCompanion(variant) && fab != null;
  const target = tokens['ki-layout-touch-target'];
  const gap = tokens['ki-toolbar-gap'];
  const zero = tokens['ki-layout-spacing-zero'];
  const edge = tokens['ki-outline-hairline-width'];
  const padding = tokens['ki-toolbar-padding'];
  const rowPadding = docked ? tokens['ki-toolbar-docked-padding-inline'] : padding;
  const start = rowPadding + (docked ? (safeAreaInsets?.start ?? zero) : zero);
  const end = rowPadding + (docked ? (safeAreaInsets?.end ?? zero) : zero);
  const bottom = docked ? (safeAreaInsets?.bottom ?? zero) : zero;
  const fabGap = tokens['ki-toolbar-fab-gap'];
  const [width, setWidth] = useState<number>();
  const [fabWidth, setFabWidth] = useState(zero);
  const [items, setItems] = useState<ReadonlyMap<number, MeasuredItem>>(() => new Map());
  const [focused, setFocused] = useState<string>();
  const currentFocus = useRef<string | undefined>(undefined);
  const overflowId = useId();
  const [height, setHeight] = useState(zero);
  const scroll = useRef({ hidden: false, position: scrollOffset ?? zero });
  const [hidden, setHidden] = useState(false);
  const report = useMemo(
    () => (order: number, item: MeasuredItem) => {
      setItems((previous) => new Map(previous).set(order, item));
      return () => {
        setItems((previous) => {
          if (previous.get(order) !== item) return previous;
          const remaining = new Map(previous);
          remaining.delete(order);
          return remaining;
        });
      };
    },
    [],
  );
  const focus = useMemo(
    () => (identity: string, value: boolean) => {
      if (value) currentFocus.current = identity;
      else if (currentFocus.current === identity) currentFocus.current = undefined;
      setFocused(currentFocus.current);
    },
    [],
  );
  const { opacity } = useOverlayMotion(
    !hidden,
    reducedMotion,
    tokens['ki-toolbar-scroll-duration'],
    tokens['ki-toolbar-scroll-easing'],
  );

  const runs = overlayTextRuns(children);
  const rows = runs.map((_, order) => items.get(order));
  const available =
    width === undefined
      ? undefined
      : width - start - end - 2 * edge - (companion && !vertical ? fabWidth + fabGap : zero);
  const mountWidth =
    available !== undefined && rows.every((item) => item !== undefined)
      ? toolbarVisibleCount(
          rows.map(({ width }) => width),
          available,
          gap,
          target,
        )
      : runs.length;
  // A passive divider may fall in the overflow tail. It never becomes a menu action.
  const tail = vertical ? [] : rows.slice(mountWidth);
  const first: NavigationIntent = 'first';
  const hasOverflow =
    rovingFocusIndex(tail, -1, first, {
      isFocusable: (entry) => entry?.action !== undefined,
    }) !== null;
  useLayoutEffect(() => {
    if (!hasOverflow) focus(overflowId, false);
    const offset = scrollOffset ?? zero;
    // Child layout cleanups may release focus in the same commit as the scroll update.
    scroll.current = hideOnScroll
      ? toolbarScrollState(scroll.current, offset, scrollExtent ?? Infinity, !!currentFocus.current)
      : { position: offset, hidden: false };
    setHidden(scroll.current.hidden);
  }, [hideOnScroll, scrollOffset, scrollExtent, focused, hasOverflow, overflowId, focus, zero]);
  const needsWrap = !hasOverflow || tail.some((entry) => !entry?.action);
  const fill = tokens[tone === 'vibrant' ? 'ki-toolbar-vibrant-bg' : 'ki-toolbar-bg'];
  const ink = tokens[tone === 'vibrant' ? 'ki-toolbar-vibrant-fg' : 'ki-toolbar-fg'];
  const text = { color: ink, fontFamily: tokens['ki-typography-family-body'] };
  const border = formInk(tokens, tokens['ki-toolbar-border'], fill);
  const measure = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
    setHeight(event.nativeEvent.layout.height);
  };
  const animatedScroll = hideOnScroll && (hidden || scroll.current.position !== zero);
  const slide = reducedMotion
    ? undefined
    : [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [height, zero] }) }];

  return (
    <Animated.View
      onLayout={measure}
      testID="kimen-toolbar-layout"
      pointerEvents={hidden ? 'none' : undefined}
      style={{
        direction,
        flexDirection: vertical ? 'column' : 'row',
        alignItems: 'center',
        gap: fabGap,
        opacity: animatedScroll ? opacity : undefined,
        transform: animatedScroll ? slide : undefined,
      }}
    >
      <View
        testID="kimen-toolbar-surface"
        style={{
          direction,
          flexDirection: vertical ? 'column' : 'row',
          flexWrap: needsWrap ? 'wrap' : 'nowrap',
          flexShrink: 1,
          flexGrow: docked ? 1 : undefined,
          alignItems: 'center',
          justifyContent: docked ? 'space-around' : undefined,
          backgroundColor: fill,
          borderColor: border,
          borderWidth: edge,
          borderRadius: tokens[docked ? 'ki-toolbar-docked-radius' : 'ki-toolbar-radius'],
          boxShadow: floating ? tokens['ki-toolbar-shadow'].slice() : undefined,
          gap,
          paddingStart: start,
          paddingEnd: end,
          paddingTop: padding,
          paddingBottom: padding + bottom,
          minHeight: vertical
            ? undefined
            : bottom + tokens[docked ? 'ki-toolbar-height' : 'ki-toolbar-undocked-min-height'],
        }}
      >
        <NavigationName label={label} role="toolbar" />
        {runs.map((run, order) => (
          <ToolbarItem
            key={typeof run === 'string' ? order : run.key}
            node={
              typeof run === 'string' ? (
                <OverlayContent style={text}>{run}</OverlayContent>
              ) : (
                run.node
              )
            }
            order={order}
            hidden={hasOverflow && order >= mountWidth && rows[order]?.action !== undefined}
            report={report}
            onFocus={focus}
          />
        ))}
        {hasOverflow && (
          <MenuHostChecked.Provider value>
            <KiMenu
              label={overflowLabel}
              closeLabel={closeLabel}
              placement={docked ? 'top-end' : 'bottom-end'}
              anchor={
                <MenuAnchor
                  accessibilityLabel={overflowLabel}
                  compact={zero}
                  fill={fill}
                  ink={ink}
                  onFocus={() => {
                    focus(overflowId, true);
                  }}
                  onBlur={() => {
                    focus(overflowId, false);
                  }}
                  onAccessibilityTap={menuAnchorAction}
                >
                  <DecorativeGlyph
                    name="ellipsis"
                    size={tokens['ki-icon-size-md']}
                    ink={ink}
                    strokeWidth={tokens['ki-glyph-stroke-width']}
                  />
                </MenuAnchor>
              }
            >
              {tail.map((entry) => {
                const action = entry?.action;
                return (
                  entry &&
                  action && (
                    <KiMenuItem
                      key={entry.identity}
                      value={entry.identity}
                      disabled={action.disabled}
                      type={action.checked === undefined ? 'item' : 'checkbox'}
                      {...(action.checked !== undefined ? { checked: action.checked } : {})}
                      onClick={action.activate}
                    >
                      {action.label}
                    </KiMenuItem>
                  )
                );
              })}
            </KiMenu>
          </MenuHostChecked.Provider>
        )}
      </View>
      {companion && (
        <View
          onLayout={(event) => {
            setFabWidth(event.nativeEvent.layout.width);
          }}
          style={styles.companion}
        >
          <OverlayContent style={text}>{fab}</OverlayContent>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ companion: { flexShrink: 0 } });
