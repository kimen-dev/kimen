import '#kimen-glyph/check';
import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';

import { getIcon } from '#kimen-shared/icon-registry';
import { generatedListItemHref, listItemHasConflict } from '#kimen-shared/list-item-policy';
import {
  listItemLabel,
  listItemOptionValue,
  normalizeListItemText,
} from '#kimen-shared/list-item-text';
import {
  Children,
  Fragment,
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
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ViewProps, ViewStyle } from 'react-native';

import {
  countAuthoredControls,
  hasAuthoredName,
  isAuthoredControl,
} from './authored-interaction.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { ContentFocus, useContentFocus } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiListItemProps } from './generated/ki-list-item.js';
import type { KiListItemProps } from './generated/ki-list-item.js';
import { iconAccessibilityLabel, isAccessibilityIcon } from './icon-accessibility.js';
import type { KiIconProps } from './ki-icon.js';
import { KiLink } from './ki-link.js';
import type { KiLinkProps } from './ki-link.js';
import { ListRowContext } from './list-row.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiListItemProps } from './generated/ki-list-item.js';

function hasTextOrContent(content: ReactNode): boolean {
  return overlayTextRuns(content).some((entry) => typeof entry !== 'string' || entry.trim() !== '');
}

function hiddenFromAccessibility(props: ViewProps): boolean {
  return (
    StyleSheet.flatten(props.style)?.display === 'none' ||
    props.accessibilityElementsHidden === true ||
    props['aria-hidden'] === true ||
    props.importantForAccessibility === 'no-hide-descendants' ||
    props.importantForAccessibility === 'no'
  );
}

function rowText(content: ReactNode, separator = ' ', forTrailingControl = false): string {
  return overlayTextRuns(content)
    .map((entry) => {
      if (typeof entry === 'string') return entry;
      const { node } = entry;
      if (!isValidElement<ViewProps & Pick<KiIconProps, 'label' | 'name'>>(node)) return '';
      const props = node.props;
      if (isAuthoredControl(node)) return '';
      const hidden = forTrailingControl
        ? hiddenFromAccessibility(props)
        : StyleSheet.flatten(props.style)?.display === 'none';
      if (hidden) return '';
      if (forTrailingControl) {
        const name = props['aria-label'] ?? props.accessibilityLabel;
        if (name !== undefined) return name;
        if (isAccessibilityIcon(node.type) && getIcon(props.name))
          return iconAccessibilityLabel(props.label) ?? '';
      }
      if (node.type !== Text && node.type !== View) return '';
      const role = props.role ?? props.accessibilityRole;
      const semanticRole = role !== undefined && role !== 'none' && props.role !== 'presentation';
      if (!forTrailingControl && (hasAuthoredName(props) || semanticRole)) return '';
      return rowText(props.children, node.type === Text ? '' : ' ', forTrailingControl);
    })
    .join(separator);
}

function hasExposedContent(content: ReactNode): boolean {
  return Children.toArray(content).some((node) => {
    if (typeof node === 'string') return node.trim() !== '';
    if (!isValidElement<ViewProps & Pick<KiIconProps, 'label' | 'name'>>(node))
      return typeof node === 'number' || typeof node === 'bigint';
    const props = node.props;
    if (hiddenFromAccessibility(props)) return false;
    if (isAccessibilityIcon(node.type))
      return iconAccessibilityLabel(props.label) !== undefined && Boolean(getIcon(props.name));
    // Opaque components can expose content through their own rendering.
    return (
      (node.type !== Fragment && node.type !== Text && node.type !== View) ||
      hasAuthoredName(props) ||
      hasExposedContent(props.children)
    );
  });
}

function nameTrailingControl(content: ReactNode, rowLabel: string): ReactNode {
  if (Array.isArray(content))
    return content.map((child: ReactNode) => nameTrailingControl(child, rowLabel));
  if (
    isValidElement<ViewProps>(content) &&
    (content.type === Fragment ||
      ((content.type === View || content.type === ScrollView) && !isAuthoredControl(content)))
  ) {
    return cloneElement(content, undefined, nameTrailingControl(content.props.children, rowLabel));
  }
  if (!isAuthoredControl(content) || content.type === KiLink || hasAuthoredName(content.props))
    return content;

  const { children } = content.props;
  if (countAuthoredControls(children) > 0) {
    const name = normalizeListItemText(rowText(children, ' ', true));
    return cloneElement(content, { accessibilityLabel: name || rowLabel });
  }
  return hasExposedContent(children)
    ? content
    : cloneElement(content, { accessibilityLabel: rowLabel });
}

/** Composes a passive, navigational or selectable native list row. */
export function KiListItem(props: KiListItemProps): ReactElement {
  const { children, disabled, end, href, secondary, selected, size, start, value } =
    resolveKiListItemProps(props);
  const { tokens, direction, boldText } = useComponentTheme('ki-list');
  const { route } = useThemeContext();
  const group = use(ListRowContext);
  const id = useId();
  const { focused, focusEvents } = useContentFocus();
  const [pressed, setPressed] = useState(false);
  const warned = useRef(false);
  const register = group?.register;
  const unregister = group?.unregister;
  const index = group?.index;
  const mode = group?.mode ?? 'none';
  const option = mode !== 'none';
  const checked = option && (group?.selected.has(id) ?? false);
  const authored =
    isValidElement<KiLinkProps>(children) &&
    children.type === KiLink &&
    children.props.href !== undefined;
  const primary = normalizeListItemText(rowText(authored ? children.props.children : children));
  const detail = normalizeListItemText(rowText(secondary));
  const label = listItemLabel(primary, detail);
  const rowValue = listItemOptionValue(value, primary);
  const endControls = countAuthoredControls(end);
  const controlCount =
    (authored && !option ? 0 : countAuthoredControls(children)) +
    countAuthoredControls(start) +
    countAuthoredControls(secondary) +
    endControls;
  const destination = generatedListItemHref(option, authored, false, href);
  const link = !option && (authored || Boolean(destination));
  const target = option || Boolean(destination);
  const independent = Boolean(destination && controlCount > 0);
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
        '[Kimen] ki-list-item has multiple authored actions. Give each action a distinct name when possible.',
      );
    }
    warned.current = conflict;
  }, [option, authored, href, controlCount, endControls]);

  function activate(): void {
    if (disabled) return;
    if (option) group?.activate(id);
    else if (destination) navigateNative(destination, route);
  }

  const trailing = !option && endControls === 1 ? nameTrailingControl(end, label) : end;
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

  function slot(content: ReactNode, style: typeof primaryStyle, controls: number) {
    if (!independent) return <OverlayContent style={style}>{content}</OverlayContent>;
    return (
      <View pointerEvents={controls ? 'box-none' : 'none'}>
        <OverlayContent style={style}>{content}</OverlayContent>
      </View>
    );
  }

  const content = (
    <>
      <View
        pointerEvents={independent ? 'box-none' : target ? 'none' : undefined}
        accessibilityElementsHidden={target && !independent}
        importantForAccessibility={target && !independent ? 'no-hide-descendants' : 'auto'}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexGrow: 1,
          flexShrink: 1,
          gap: rowStyle.gap,
        }}
      >
        {hasTextOrContent(start) && slot(start, primaryStyle, countAuthoredControls(start))}
        <View pointerEvents={independent ? 'box-none' : undefined} style={{ flex: 1 }}>
          {slot(
            option && authored ? primary : children,
            primaryStyle,
            countAuthoredControls(children),
          )}
          {multiLine && slot(secondary, secondaryStyle, countAuthoredControls(secondary))}
        </View>
        {hasTextOrContent(trailing) && slot(trailing, secondaryStyle, endControls)}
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

  const zero = tokens['ki-layout-spacing-zero'];
  const role = option ? (mode === 'single' ? 'radio' : 'checkbox') : 'link';
  const semantics = {
    accessibilityLabel: label ? label : undefined,
    accessibilityState: { disabled, checked: option ? checked : undefined },
    accessibilityHint: primary && detail ? detail : undefined,
    importantForAccessibility: 'yes' as const,
  };
  const targetStyle: ViewStyle = independent
    ? {
        position: 'absolute',
        top: zero,
        bottom: zero,
        start: zero,
        end: zero,
        minWidth: touch,
        minHeight: touch,
      }
    : rowStyle;
  const surface = !target ? (
    <View accessible={false} focusable={false} role="listitem" style={rowStyle}>
      {content}
    </View>
  ) : disabled ? (
    <View
      {...semantics}
      accessible={!android}
      screenReaderFocusable={android}
      focusable={false}
      role={android ? role : undefined}
      pointerEvents="none"
      style={targetStyle}
    >
      {independent ? undefined : content}
    </View>
  ) : (
    <Pressable
      {...semantics}
      accessible
      focusable
      role={role}
      {...focusEvents}
      onPressIn={() => {
        setPressed(true);
      }}
      onPressOut={() => {
        setPressed(false);
      }}
      onPress={activate}
      onAccessibilityTap={activate}
      style={targetStyle}
    >
      {independent ? undefined : content}
    </Pressable>
  );
  return independent ? (
    <View style={rowStyle}>
      {surface}
      {content}
    </View>
  ) : (
    surface
  );
}

canonicalGenUiViews.set(KiListItem, 'ki-list-item');
