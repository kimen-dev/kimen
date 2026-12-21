import '#kimen-glyph/ellipsis';

import { hasToolbarCompanion } from '#kimen-shared/ki-toolbar-layout';
import { toolbarScrollState } from '#kimen-shared/ki-toolbar-scroll';
import { isValidElement, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { readAccessibilityProp, nativeName } from './accessibility-props.js';
import type { NativeAccessibilityProps } from './accessibility-props.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { formInk } from './form-contrast.js';
import type { KiToolbarProps } from './generated/ki-toolbar.js';
import { resolveKiToolbarProps } from './generated/ki-toolbar.js';
import { GroupedControl } from './grouped-control.js';
import { dividerKind, hasKind } from './list-kinds.js';
import { ToolbarCompanionFocus } from './toolbar-companion-focus.js';
import { isMarkedInteractive } from './interactive-mark.js';
import { NavigationName, disabledAndroidFocus } from './navigation-accessibility.js';
import { OverlayContent } from './overlay-content.js';
import { useOverlayMotion } from './overlay-motion.js';
import { overlayTextRuns } from './overlay-text.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';
import type { ToolbarOverflow } from './toolbar-overflow.js';
import { ToolbarControl } from './toolbar-control.js';
import { toolbarVisibleCount } from './toolbar-layout.js';

export type { KiToolbarProps } from './generated/ki-toolbar.js';

interface ActionProps extends NativeAccessibilityProps {
  readonly children?: ReactNode;
  readonly label?: string;
  readonly loading?: boolean;
}

type ItemKey = string | number;

interface MeasuredItem {
  readonly width: number;
  readonly text: string;
  readonly control:
    | {
        readonly checked: boolean | undefined;
        readonly activate: () => void;
      }
    | undefined;
}

function isToolbarAction(node: ReactNode): node is ReactElement<ActionProps> {
  return isValidElement(node) && typeof node.type === 'function' && isMarkedInteractive(node.type);
}

function staticName(props: ActionProps | undefined): string | undefined {
  const explicit = props && readAccessibilityProp(props, nativeName)?.trim();
  if (explicit) return explicit;
  const label = props?.label?.trim();
  if (label) return label;
  const content = props?.children;
  if (typeof content !== 'string' && typeof content !== 'number') return undefined;
  const plain = String(content).trim();
  return plain === '' ? undefined : plain;
}

function ToolbarItem({
  node,
  itemKey,
  actionProps,
  hidden,
  report,
  onFocus,
  divider,
  flexDirection,
}: {
  node: ReactNode;
  itemKey: ItemKey;
  actionProps: ActionProps | undefined;
  hidden: boolean;
  divider: boolean;
  flexDirection: 'row' | 'column';
  report: (key: ItemKey, item: MeasuredItem) => () => void;
  onFocus: (identity: string, value: boolean) => void;
}) {
  const { tokens } = useComponentTheme();
  const activation = useRef<(() => void) | null>(null);
  const [width, setWidth] = useState<number>();
  const [text, setText] = useState('');
  // Null means that no decorated control has committed for this item.
  const [checked, setChecked] = useState<boolean | null | undefined>(null);
  useLayoutEffect(() => {
    if (width === undefined) return;
    return report(itemKey, {
      width,
      text,
      control:
        checked !== null
          ? {
              checked,
              activate: () => {
                activation.current?.();
              },
            }
          : undefined,
    });
  }, [itemKey, report, width, text, checked]);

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
          : divider
            ? { alignSelf: 'stretch', flexDirection }
            : undefined
      }
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
      }}
    >
      <GroupedControl.Provider
        value={
          actionProps
            ? {
                onTextLayout: staticName(actionProps)
                  ? undefined
                  : ({ nativeEvent: { lines } }) => {
                      setText(
                        lines
                          .map((line) => line.text)
                          .join('')
                          .replaceAll(/\s+/gu, ' ')
                          .trim(),
                      );
                    },
                decorate: (control, state) => (
                  <ToolbarControl
                    control={control}
                    state={state}
                    activation={activation}
                    publishChecked={setChecked}
                    hidden={hidden}
                    updateFocus={onFocus}
                  />
                ),
                host: hidden
                  ? {
                      accessible: false,
                      focusable: false,
                      importantForAccessibility: 'no-hide-descendants',
                    }
                  : disabledAndroidFocus(actionProps.disabled === true),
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
    testID,
  } = resolveKiToolbarProps(props);
  const { tokens, direction, reducedMotion, increasedContrast } = useComponentTheme('ki-toolbar');
  const localized = useLocalizer('ki-toolbar');
  const docked = variant === 'docked';
  const floating = variant === 'floating';
  const vertical = !docked && orientation === 'vertical';
  const flexDirection = vertical ? 'column' : 'row';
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
  const [items, setItems] = useState<ReadonlyMap<ItemKey, MeasuredItem>>(() => new Map());
  const [focused, setFocused] = useState<string>();
  const currentFocus = useRef<string | undefined>(undefined);
  const overflowId = useId();
  const [height, setHeight] = useState(zero);
  const scroll = useRef({ hidden: false, position: scrollOffset ?? zero });
  const [visibility, setVisibility] = useState<'visible' | 'hidden' | 'revealed-by-focus'>(
    'visible',
  );
  const hidden = visibility === 'hidden';
  const report = useMemo(
    () => (key: ItemKey, item: MeasuredItem) => {
      setItems((previous) => new Map(previous).set(key, item));
      return () => {
        setItems((previous) => {
          if (previous.get(key) !== item) return previous;
          const remaining = new Map(previous);
          remaining.delete(key);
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
    reducedMotion || visibility === 'revealed-by-focus',
    tokens['ki-toolbar-scroll-duration'],
    tokens['ki-toolbar-scroll-easing'],
  );

  const rows = overlayTextRuns(children).map((run, order) => {
    const key = typeof run === 'string' ? order : run.key;
    const measured = items.get(key);
    const actionProps =
      typeof run !== 'string' && isToolbarAction(run.node) ? run.node.props : undefined;
    const name = staticName(actionProps) ?? measured?.text;
    // Read the authored name in the same render that supplies the keyed control's new activation.
    const action = measured?.control && name ? { ...measured.control, name } : undefined;
    return { key, run, actionProps, width: measured?.width, action };
  });
  const widths = rows.map(({ width }) => width);
  const available =
    width === undefined
      ? undefined
      : width - start - end - 2 * edge - (companion && !vertical ? fabWidth + fabGap : zero);
  const mountWidth =
    available !== undefined && widths.every((width) => width !== undefined)
      ? toolbarVisibleCount(widths, available, gap, target)
      : rows.length;
  // A passive divider may fall in the overflow tail. It never becomes a menu action.
  const tail = vertical ? [] : rows.slice(mountWidth);
  const [Overflow, setOverflow] = useState<typeof ToolbarOverflow>();
  const hasOverflow = tail.some(({ action }) => action !== undefined);
  useLayoutEffect(() => {
    if (!hasOverflow || Overflow) return;
    let mounted = true;
    void import('./toolbar-overflow.js').then(({ ToolbarOverflow }) => {
      if (mounted) setOverflow(() => ToolbarOverflow);
    });
    return () => {
      mounted = false;
    };
  }, [hasOverflow, Overflow]);
  useLayoutEffect(() => {
    if (!hasOverflow) focus(overflowId, false);
    const offset = scrollOffset ?? zero;
    // Child layout cleanups may release focus in the same commit as the scroll update.
    const hasFocus = currentFocus.current !== undefined;
    scroll.current = hideOnScroll
      ? toolbarScrollState(scroll.current, offset, scrollExtent ?? Infinity, hasFocus)
      : { position: offset, hidden: false };
    const scrolledOut = scroll.current.hidden;
    setVisibility((previous) => {
      if (scrolledOut) return 'hidden';
      if (hasFocus) return 'revealed-by-focus';
      // Blurring leaves the bar where focus revealed it until scroll hides it again.
      return previous === 'hidden' ? 'visible' : previous;
    });
  }, [hideOnScroll, scrollOffset, scrollExtent, focused, hasOverflow, overflowId, focus, zero]);
  const fill = tokens[tone === 'vibrant' ? 'ki-toolbar-vibrant-bg' : 'ki-toolbar-bg'];
  const ink = tokens[tone === 'vibrant' ? 'ki-toolbar-vibrant-fg' : 'ki-toolbar-fg'];
  const text = { color: ink, fontFamily: tokens['ki-typography-family-body'] };
  const border = increasedContrast
    ? formInk(tokens, tokens['ki-toolbar-border'], fill)
    : tokens['ki-toolbar-border'];
  const measure = (event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
    setHeight(event.nativeEvent.layout.height);
  };
  const animatedScroll = hideOnScroll && (hidden || scroll.current.position !== zero);
  const slide = reducedMotion
    ? undefined
    : [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [height, zero] }) }];
  const controls = rows.map(({ key, run, actionProps, action }, order) => (
    <ToolbarItem
      key={key}
      itemKey={key}
      actionProps={actionProps}
      node={
        typeof run === 'string' ? <OverlayContent style={text}>{run}</OverlayContent> : run.node
      }
      flexDirection={flexDirection}
      divider={
        typeof run !== 'string' && isValidElement(run.node) && hasKind(run.node.type, dividerKind)
      }
      hidden={Overflow !== undefined && !vertical && order >= mountWidth && action !== undefined}
      report={report}
      onFocus={focus}
    />
  ));

  return (
    <Animated.View
      onLayout={measure}
      testID={testID ?? 'kimen-toolbar-layout'}
      pointerEvents={hidden ? 'none' : undefined}
      style={{
        direction,
        flexDirection,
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
          flexDirection,
          flexShrink: 1,
          flexGrow: docked ? 1 : undefined,
          alignItems: 'center',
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
        {/* Changing the scroll axis swaps native hosts and remounts their children. */}
        <ScrollView
          testID="kimen-toolbar-scroll"
          horizontal
          scrollEnabled={!vertical}
          focusable={false}
          keyboardShouldPersistTaps="handled"
          style={{
            flexGrow: docked ? 1 : zero,
            flexShrink: vertical ? zero : 1,
            overflow: vertical ? 'visible' : 'scroll',
          }}
          contentContainerStyle={{
            direction,
            flexDirection,
            alignItems: 'center',
            gap,
            flexGrow: docked ? 1 : undefined,
            justifyContent: docked ? 'space-around' : undefined,
          }}
        >
          {controls}
        </ScrollView>
        {hasOverflow && Overflow && (
          <Overflow
            label={localized('overflowLabel', overflowLabel)}
            closeLabel={localized('closeLabel', closeLabel)}
            docked={docked}
            compact={zero}
            fill={fill}
            ink={ink}
            onFocus={() => {
              focus(overflowId, true);
            }}
            onBlur={() => {
              focus(overflowId, false);
            }}
            actions={tail.flatMap(({ key, actionProps, action }) =>
              action
                ? {
                    key,
                    value: String(key),
                    label: action.name,
                    disabled: actionProps?.disabled === true || actionProps?.loading === true,
                    type: action.checked === undefined ? 'item' : 'checkbox',
                    ...(action.checked === undefined ? {} : { checked: action.checked }),
                    onClick: action.activate,
                  }
                : [],
            )}
          >
            <DecorativeGlyph
              name="ellipsis"
              size={tokens['ki-icon-size-md']}
              ink={ink}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          </Overflow>
        )}
      </View>
      {companion && (
        <View
          onLayout={(event) => {
            setFabWidth(event.nativeEvent.layout.width);
          }}
          style={styles.companion}
        >
          <ToolbarCompanionFocus.Provider value={focus}>
            <OverlayContent style={text}>{fab}</OverlayContent>
          </ToolbarCompanionFocus.Provider>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ companion: { flexShrink: 0 } });
