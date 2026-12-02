import '#kimen-glyph/check';
import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';

import { generatedListItemHref, listItemHasConflict } from '#kimen-shared/list-item-policy';
import {
  listItemLabel,
  listItemOptionValue,
  normalizeListItemText,
} from '#kimen-shared/list-item-text';
import {
  Children,
  cloneElement,
  isValidElement,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { ContentFocus } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { feedbackText } from './feedback-announcement.js';
import { resolveKiListItemProps } from './generated/ki-list-item.js';
import type { KiListItemProps } from './generated/ki-list-item.js';
import { KiLink } from './ki-link.js';
import { ListRowContext } from './list-row.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiListItemProps } from './generated/ki-list-item.js';

interface ControlContent {
  readonly children?: ReactNode;
  readonly href?: string;
  readonly accessibilityLabel?: string;
  readonly accessibilityRole?: string;
  readonly onPress?: unknown;
  readonly onKiChange?: unknown;
  readonly onAccessibilityTap?: unknown;
}

const actionRoles = new Set(['button', 'checkbox', 'link', 'radio', 'switch']);

function isControl(node: ReactNode): node is ReactElement<ControlContent> {
  if (!isValidElement<ControlContent>(node)) return false;
  const props = node.props;
  if (node.type === KiLink) return props.href !== undefined;
  return (
    node.type === Pressable ||
    Boolean(props.onPress ?? props.onKiChange ?? props.onAccessibilityTap) ||
    actionRoles.has(props.accessibilityRole ?? '')
  );
}

function controlsIn(content: ReactNode): number {
  return Children.toArray(content).reduce<number>((count, child) => {
    if (isControl(child)) return count + 1;
    return isValidElement<ControlContent>(child) ? count + controlsIn(child.props.children) : count;
  }, 0);
}

function hasTextOrContent(content: ReactNode): boolean {
  return overlayTextRuns(content).some((entry) => typeof entry !== 'string' || entry.trim() !== '');
}

/** Composes a passive, navigational or selectable native list row. */
export function KiListItem(props: KiListItemProps): ReactElement {
  const { children, disabled, end, href, secondary, selected, size, start, value } =
    resolveKiListItemProps(props);
  const { tokens, direction, boldText } = useComponentTheme('ki-list');
  const { route } = useThemeContext();
  const group = use(ListRowContext);
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const warned = useRef(false);
  const register = group?.register;
  const unregister = group?.unregister;
  const index = group?.index;
  const mode = group?.mode ?? 'none';
  const option = mode !== 'none';
  const checked = option && (group?.selected.has(id) ?? false);
  const authored =
    isValidElement<ControlContent>(children) &&
    children.type === KiLink &&
    children.props.href !== undefined;
  const primary = normalizeListItemText(
    feedbackText(authored ? children.props.children : children),
  );
  const detail = normalizeListItemText(feedbackText(secondary));
  const label = listItemLabel(primary, detail);
  const rowValue = listItemOptionValue(value, primary);
  const endControls = controlsIn(end);
  const controlCount =
    (authored && !option ? 0 : controlsIn(children)) +
    controlsIn(start) +
    controlsIn(secondary) +
    endControls;
  const destination = generatedListItemHref(option, authored, controlCount > 0, href);
  const link = !option && (authored || Boolean(destination));
  const target = option || Boolean(destination);
  const android = Platform.OS === 'android';

  useLayoutEffect(() => {
    if (index !== undefined)
      register?.({ id, index, label, value: rowValue, disabled, authoredSelected: selected });
  }, [register, id, index, label, rowValue, disabled, selected]);

  useLayoutEffect(
    () => () => {
      unregister?.(id);
    },
    [unregister, id],
  );

  useEffect(() => {
    if (!__DEV__) return;
    const conflict = listItemHasConflict(option, authored, href, controlCount, endControls > 0);
    if (conflict && !warned.current) {
      console.warn(
        '[Kimen] ki-list-item supports one interactive element: a link, an option, or one control in the end slot.',
      );
    }
    warned.current = conflict;
  }, [option, authored, href, controlCount, endControls]);

  function activate(): void {
    if (disabled) return;
    if (option) group?.activate(id);
    else if (destination) navigateNative(destination, route);
  }

  const trailing =
    !option &&
    endControls === 1 &&
    isControl(end) &&
    end.type !== KiLink &&
    !end.props.accessibilityLabel &&
    !feedbackText(end.props.children)
      ? cloneElement(end, { accessibilityLabel: label })
      : end;
  const step = size === 'sm' || size === 'lg' || size === 'xl' ? (`${size}-` as const) : '';
  const multiLine = hasTextOrContent(secondary);
  const primarySize = tokens[`ki-list-item-${step}primary-font-size`];
  const markSize = tokens['ki-list-item-indicator-size'].em * primarySize;
  const active = pressed && !disabled;
  const shape =
    option || link ? tokens['ki-list-item-interactive-radius'] : tokens['ki-list-item-radius'];
  const touch = tokens['ki-layout-touch-target'];
  const background =
    checked || active
      ? tokens['ki-list-item-selected-bg']
      : target || link
        ? tokens['ki-list-item-interactive-bg']
        : undefined;
  const ink =
    checked || active ? tokens['ki-list-item-selected-fg'] : tokens['ki-list-item-primary-fg'];
  const color = boldText
    ? tokens['ki-typography-weight-body-bold']
    : tokens['ki-list-item-primary-font-weight'];
  const primaryStyle = {
    color: ink,
    fontSize: primarySize,
    lineHeight: tokens[`ki-list-item-${step}primary-line-height`],
    fontFamily: tokens['ki-typography-family-body'],
    fontWeight: color,
  };
  const secondaryStyle = {
    ...primaryStyle,
    color: checked || active ? ink : tokens['ki-list-item-secondary-fg'],
    fontSize: tokens[`ki-list-item-${step}secondary-font-size`],
    lineHeight: tokens[`ki-list-item-${step}secondary-line-height`],
  };
  const selectedCheckbox = checked && mode === 'multiple';
  const choiceRadius =
    tokens[mode === 'single' ? 'ki-list-item-radio-radius' : 'ki-list-item-checkbox-radius'];
  const optionWidth = tokens['ki-list-item-indicator-border-width'];
  const checkBackground = tokens['ki-list-item-checkbox-selected-bg'];
  const glyphStroke = tokens['ki-glyph-stroke-width'];
  const preferredHeight = multiLine
    ? tokens[`ki-list-item-${step}min-height-multiline`]
    : tokens[`ki-list-item-${step}min-height`];

  const rowStyle: ViewStyle = {
    direction,
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens[`ki-list-item-${step}gap`],
    minHeight: Math.max(
      target || link ? touch : tokens['ki-density-target-min'],
      preferredHeight + tokens['ki-density-control-offset'],
    ),
    minWidth: target ? touch : undefined,
    paddingInline: tokens[`ki-list-item-${step}padding-inline`],
    paddingBlock: tokens[`ki-list-item-${step}padding-block`],
    borderRadius: shape,
    backgroundColor: background,
  };

  const content = (
    <>
      <View
        pointerEvents={target ? 'none' : undefined}
        accessibilityElementsHidden={target}
        importantForAccessibility={target ? 'no-hide-descendants' : 'auto'}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexGrow: 1,
          flexShrink: 1,
          gap: rowStyle.gap,
        }}
      >
        {hasTextOrContent(start) && <OverlayContent style={primaryStyle}>{start}</OverlayContent>}
        <View style={{ flex: 1 }}>
          <OverlayContent style={primaryStyle}>
            {option && authored ? primary : children}
          </OverlayContent>
          {multiLine && <OverlayContent style={secondaryStyle}>{secondary}</OverlayContent>}
        </View>
        {hasTextOrContent(trailing) && (
          <OverlayContent style={secondaryStyle}>{trailing}</OverlayContent>
        )}
      </View>
      {link && (
        <DecorativeGlyph
          name={direction === 'rtl' ? 'chevron-left' : 'chevron-right'}
          size={markSize}
          ink={ink}
          strokeWidth={glyphStroke}
        />
      )}
      {option && (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: markSize,
            height: markSize,
            borderRadius: choiceRadius,
            borderWidth: optionWidth,
            borderColor: selectedCheckbox ? checkBackground : ink,
            backgroundColor: selectedCheckbox ? checkBackground : undefined,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {selectedCheckbox && (
            <DecorativeGlyph
              name="check"
              size={markSize - 2 * optionWidth}
              ink={tokens['ki-list-item-checkbox-selected-fg']}
              strokeWidth={glyphStroke}
            />
          )}
          {mode === 'single' && checked && (
            <View
              style={{
                width: markSize / 2,
                height: markSize / 2,
                borderRadius: choiceRadius,
                backgroundColor: ink,
              }}
            />
          )}
        </View>
      )}
      {active && (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: tokens['ki-layout-spacing-zero'],
            bottom: tokens['ki-layout-spacing-zero'],
            start: tokens['ki-layout-spacing-zero'],
            end: tokens['ki-layout-spacing-zero'],
            borderRadius: shape,
            borderWidth: tokens['ki-outline-hairline-width'],
            borderColor: tokens['ki-text-high-em'],
          }}
        />
      )}
      {focused && !disabled && <ContentFocus radius={shape} />}
    </>
  );

  return target ? (
    <Pressable
      accessible={!disabled || !android}
      screenReaderFocusable={disabled && android}
      focusable={!disabled}
      importantForAccessibility="yes"
      disabled={disabled}
      role={option ? 'option' : 'link'}
      accessibilityLabel={label ? label : undefined}
      accessibilityState={{ disabled, selected: option ? checked : undefined }}
      accessibilityHint={primary && detail ? detail : undefined}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPressIn={() => {
        setPressed(!disabled);
      }}
      onPressOut={() => {
        setPressed(false);
      }}
      onPress={activate}
      onAccessibilityTap={activate}
      style={rowStyle}
    >
      {content}
    </Pressable>
  ) : (
    <View accessible={false} focusable={false} role="listitem" style={rowStyle}>
      {content}
    </View>
  );
}
