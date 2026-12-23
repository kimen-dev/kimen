import '#kimen-glyph/check';
import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';

import { generatedListItemHref, listItemHasConflict } from '#kimen-shared/list-item-policy';
import {
  cloneElement,
  isValidElement,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import type { ViewProps, ViewStyle } from 'react-native';

import { accessibleIconName } from './accessible-icon-name.js';
import { isAccessibilitySubtreeHidden } from './accessibility-visibility.js';
import { authoredChildren } from './authored-children.js';
import {
  countAuthoredControls,
  hasAuthoredName,
  isAuthoredControl,
  isDisabledAction,
} from './authored-interaction.js';
import { ContentFocus } from './content-focus.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { useNativeFocus } from './native-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiListItemProps } from './generated/ki-list-item.js';
import type { KiListItemProps } from './generated/ki-list-item.js';
import { resolveAccessibleName } from './inline-label.js';
import { listRowIdentity, ListRowContext } from './list-row.js';
import { isNativeLink, isNativeLinkType } from './native-link-type.js';
import { navigateNative } from './navigation.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiListItemProps } from './generated/ki-list-item.js';

/** Keeps a composed action's disabled touches within its native bounds. */
export function KiListItemAction({
  children,
  disabled,
}: {
  readonly children: ReactNode;
  readonly disabled: boolean;
}): ReactElement {
  return (
    <View
      accessible={false}
      collapsable={false}
      pointerEvents={disabled ? 'box-only' : 'box-none'}
      onStartShouldSetResponder={disabled ? () => true : undefined}
    >
      {children}
    </View>
  );
}

function hasTextOrContent(content: ReactNode): boolean {
  return authoredChildren(content).some(
    (entry) => typeof entry !== 'string' || entry.trim() !== '',
  );
}

// Preserve the native name when the action already has an authored caption.
function hasAuthoredCaption(content: ReactNode): boolean {
  return authoredChildren(content).some((child) => {
    if (!isValidElement<ViewProps>(child))
      return typeof child !== 'object' && String(child).trim() !== '';
    const { props } = child;
    if (isAccessibilitySubtreeHidden(props) || isAuthoredControl(child)) return false;
    const icon = accessibleIconName(child);
    if (icon !== undefined) return Boolean(icon);
    return (
      (props.importantForAccessibility !== 'no' && hasAuthoredName(props)) ||
      hasAuthoredCaption(props.children)
    );
  });
}

function authoredRowActions(children: ReactNode, linked: boolean, rowLabel?: string): ReactNode {
  return authoredChildren(children).map((child) => {
    if (!isValidElement<ViewProps>(child)) return child;
    const label = isAccessibilitySubtreeHidden(child.props) ? undefined : rowLabel;
    if (!isAuthoredControl(child)) {
      if (
        (linked || label !== undefined) &&
        (child.type === View || child.type === ScrollView || child.type === Text)
      ) {
        return cloneElement(
          child,
          undefined,
          authoredRowActions(child.props.children, linked, label),
        );
      }
      return child;
    }

    let action = child;
    if (label !== undefined && !isNativeLinkType(child.type) && !hasAuthoredName(child.props)) {
      const { children: caption, label: explicit } = child.props;
      if (
        explicit?.trim() ||
        countAuthoredControls(caption) !== 0 ||
        !hasAuthoredCaption(caption)
      ) {
        const name = resolveAccessibleName({
          children: caption,
          label: explicit,
          exclude: isAuthoredControl,
          defaultName: label,
        });
        if (name) action = cloneElement(child, { accessibilityLabel: name });
      }
    }
    if (!linked) return action;

    return (
      <KiListItemAction key={child.key} disabled={isDisabledAction(child.props)}>
        {action}
      </KiListItemAction>
    );
  });
}

/** Composes a passive, navigational or selectable native list row. */
export function KiListItem(props: KiListItemProps): ReactElement {
  const { children, disabled, end, href, secondary, selected, size, start, value, testID } =
    resolveKiListItemProps(props);
  const { tokens, direction, boldText } = useComponentTheme('ki-list');
  const { route } = useThemeContext();
  const group = use(ListRowContext);
  const id = useId();
  const { focused, focusEvents } = useNativeFocus();
  const [pressed, setPressed] = useState(false);
  const warned = useRef(false);
  const focusTarget = useRef<ComponentRef<typeof View>>(null);
  const register = group?.register;
  const unregister = group?.unregister;
  const index = group?.index;
  const mode = group?.mode ?? 'none';
  const option = mode !== 'none';
  const checked = option && (group?.selected.has(id) ?? false);
  const authored = isNativeLink(children) && children.props.href !== undefined;
  const caption = authored ? children.props.children : children;
  const {
    primary,
    detail,
    label,
    value: rowValue,
  } = listRowIdentity({
    children: caption,
    secondary,
    value,
  });
  const unavailable = disabled;
  const endControls = countAuthoredControls(end);
  const primaryControls = authored && !option ? 0 : countAuthoredControls(children);
  const secondaryControls = countAuthoredControls(secondary);
  const controlCount =
    primaryControls + secondaryControls + countAuthoredControls(start) + endControls;
  const destination = generatedListItemHref(option, authored, false, href);
  const link = !option && (authored || Boolean(destination));
  const target = option || Boolean(destination);
  const android = Platform.OS === 'android';

  useLayoutEffect(() => {
    if (index !== undefined)
      register?.({
        id,
        index,
        label,
        value: rowValue,
        disabled: unavailable,
        authoredSelected: selected,
        focusTarget,
      });
  }, [register, id, index, label, rowValue, unavailable, selected]);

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
    if (unavailable) return;
    if (option) group?.activate(id);
    else if (destination) navigateNative(destination, route);
  }

  const trailingLabel = !option && endControls === 1 ? label : undefined;
  const trailing =
    destination || trailingLabel !== undefined
      ? authoredRowActions(end, Boolean(destination), trailingLabel)
      : end;
  const touchContent = (content: ReactNode) =>
    destination ? authoredRowActions(content, true) : content;
  const step = size === 'sm' || size === 'lg' || size === 'xl' ? (`${size}-` as const) : '';
  const multiLine = hasTextOrContent(secondary);
  const primarySize = tokens[`ki-list-item-${step}primary-font-size`];
  const markSize = tokens['ki-list-item-indicator-size'].em * primarySize;
  const active = pressed && !unavailable;
  const shape =
    option || link ? tokens['ki-list-item-interactive-radius'] : tokens['ki-list-item-radius'];
  const touch = tokens['ki-layout-touch-target'];
  const background = unavailable
    ? tokens['ki-surface-disabled-low-em']
    : checked || active
      ? tokens['ki-list-item-selected-bg']
      : target || link
        ? tokens['ki-list-item-interactive-bg']
        : undefined;
  const ink = unavailable
    ? tokens['ki-text-base-em']
    : checked || active
      ? tokens['ki-list-item-selected-fg']
      : tokens['ki-list-item-primary-fg'];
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
    color: unavailable || checked || active ? ink : tokens['ki-list-item-secondary-fg'],
    fontWeight: boldText
      ? tokens['ki-typography-weight-body-bold']
      : tokens['ki-list-item-secondary-font-weight'],
    fontSize: tokens[`ki-list-item-${step}secondary-font-size`],
    lineHeight: tokens[`ki-list-item-${step}secondary-line-height`],
  };
  const selectedCheckbox = checked && mode === 'multiple';
  // As ki-checkbox and ki-radio: a control edge on its own surface while off, ink once on.
  const choiceRadius =
    tokens[mode === 'single' ? 'ki-list-item-radio-radius' : 'ki-list-item-checkbox-radius'];
  const optionWidth = tokens['ki-list-item-indicator-border-width'];
  const checkBackground = unavailable ? ink : tokens['ki-list-item-checkbox-selected-bg'];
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
    paddingBlock: tokens[`ki-list-item-${step}padding-block`] * tokens['ki-density-space-scale'],
    borderRadius: shape,
    backgroundColor: background,
  };

  const zero = tokens['ki-layout-spacing-zero'];
  const overlay = {
    position: 'absolute' as const,
    top: zero,
    bottom: zero,
    start: zero,
    end: zero,
  };
  const role = option ? (mode === 'single' ? 'radio' : 'checkbox') : 'link';
  const name = option
    ? label || value
    : primary || (!hasTextOrContent(caption) ? detail : undefined);
  const groupPrimary = primaryControls === 0;
  const groupSecondary = groupPrimary && secondaryControls === 0;
  const semantics = {
    accessibilityLabel: name === '' ? undefined : name,
    accessibilityState: { disabled: unavailable, checked: option ? checked : undefined },
    accessibilityHint: (option || groupSecondary) && primary && detail ? detail : undefined,
    importantForAccessibility: 'yes' as const,
  };
  const pressHandlers = {
    onPressIn: () => {
      setPressed(true);
    },
    onPressOut: () => {
      setPressed(false);
    },
    onPress: activate,
  };
  function semanticTarget(body: ReactNode, style: ViewStyle): ReactElement {
    return (
      <Pressable
        {...semantics}
        ref={option ? focusTarget : undefined}
        accessible={!android || !unavailable}
        screenReaderFocusable={android && unavailable}
        focusable={!unavailable}
        role={unavailable && !android ? undefined : role}
        pointerEvents={unavailable ? 'none' : undefined}
        disabled={unavailable}
        {...focusEvents}
        {...(!unavailable && pressHandlers)}
        onAccessibilityTap={unavailable ? undefined : activate}
        style={style}
      >
        {body}
      </Pressable>
    );
  }

  const primaryContent = (
    <OverlayContent style={primaryStyle}>
      {option && authored ? primary : touchContent(children)}
    </OverlayContent>
  );
  const secondaryContent = multiLine && (
    <OverlayContent style={secondaryStyle}>{touchContent(secondary)}</OverlayContent>
  );

  const content = (
    <>
      <View
        pointerEvents={option ? 'none' : undefined}
        accessibilityElementsHidden={option}
        importantForAccessibility={option ? 'no-hide-descendants' : 'auto'}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flexGrow: 1,
          flexShrink: 1,
          gap: rowStyle.gap,
        }}
      >
        {hasTextOrContent(start) && (
          <OverlayContent style={primaryStyle}>{touchContent(start)}</OverlayContent>
        )}
        <View style={{ flex: 1 }}>
          {destination &&
            semanticTarget(
              <>
                {groupPrimary && primaryContent}
                {groupSecondary && secondaryContent}
              </>,
              {
                ...(!groupPrimary && overlay),
                direction,
                minWidth: touch,
                minHeight: touch,
              },
            )}
          {(!destination || !groupPrimary) && primaryContent}
          {(!destination || !groupSecondary) && secondaryContent}
        </View>
        {hasTextOrContent(trailing) && (
          <View
            accessible={false}
            collapsable={destination ? false : undefined}
            onStartShouldSetResponder={destination ? () => true : undefined}
          >
            <OverlayContent style={secondaryStyle}>{trailing}</OverlayContent>
          </View>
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
            borderColor: checked
              ? checkBackground
              : unavailable
                ? ink
                : tokens['ki-outline-control'],
            backgroundColor: checked
              ? checkBackground
              : unavailable
                ? undefined
                : tokens['ki-surface-s0'],
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {selectedCheckbox && (
            <DecorativeGlyph
              name="check"
              size={markSize - 2 * optionWidth}
              ink={
                unavailable
                  ? tokens['ki-surface-disabled-low-em']
                  : tokens['ki-list-item-checkbox-selected-fg']
              }
              strokeWidth={glyphStroke}
            />
          )}
          {mode === 'single' && checked && (
            <View
              style={{
                width: markSize / 2,
                height: markSize / 2,
                borderRadius: choiceRadius,
                backgroundColor: unavailable
                  ? tokens['ki-surface-disabled-low-em']
                  : tokens['ki-list-item-checkbox-selected-fg'],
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
            ...overlay,
            borderRadius: shape,
            borderWidth: tokens['ki-outline-hairline-width'],
            borderColor: tokens['ki-text-high-em'],
          }}
        />
      )}
      {focused && !unavailable && <ContentFocus radius={shape} />}
    </>
  );

  if (!target)
    return (
      <View testID={testID} accessible={false} focusable={false} role="listitem" style={rowStyle}>
        {content}
      </View>
    );

  if (!destination) return semanticTarget(content, rowStyle);

  // The row receives passive touches after any descendant responder.
  return (
    <Pressable
      testID={testID}
      accessible={false}
      focusable={false}
      importantForAccessibility="no"
      disabled={unavailable}
      style={rowStyle}
      {...pressHandlers}
    >
      {content}
    </Pressable>
  );
}

canonicalGenUiViews.set(KiListItem, 'ki-list-item');
