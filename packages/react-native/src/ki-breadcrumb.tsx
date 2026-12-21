import '#kimen-glyph/more-horizontal';

import {
  formatMoreLabel,
  getCollapsedRange,
  selectBreadcrumbOverflow,
} from '#kimen-shared/ki-breadcrumb-layout';
import { findFocusableIndex } from '#kimen-shared/roving-focus';
import { Children, isValidElement, useRef, useState } from 'react';
import type { ReactElement, ReactNode, Ref } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { BreadcrumbItemContext, breadcrumbItem } from './breadcrumb-item-context.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiBreadcrumbItemProps } from './generated/ki-breadcrumb-item.js';
import { resolveKiBreadcrumbProps } from './generated/ki-breadcrumb.js';
import type { KiBreadcrumbProps } from './generated/ki-breadcrumb.js';
import { useLocalizer } from './locale-text.js';
import { NavigationName } from './navigation-accessibility.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useComponentTheme } from './theme-context.js';

export type { KiBreadcrumbProps } from './generated/ki-breadcrumb.js';

function BreadcrumbAction({
  label,
  expanded,
  controlRef,
  activate,
  children,
}: {
  label: string;
  expanded?: boolean;
  controlRef?: Ref<OverlayFocusTarget> | undefined;
  activate: () => void;
  children?: ReactNode;
}) {
  const { theme, tokens } = useComponentTheme('ki-breadcrumb');
  const [focused, setFocused] = useState(false);
  const target = tokens['ki-layout-touch-target'];
  return (
    <Pressable
      ref={controlRef}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={activate}
      onAccessibilityTap={activate}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      style={({ pressed }) => ({
        minWidth: target,
        minHeight: target,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius:
          tokens['ki-breadcrumb-radius'] +
          (expanded === undefined || theme === 'material3'
            ? 0
            : tokens['ki-corner-popup-tight'] - tokens['ki-corner-inline']),
        backgroundColor: pressed ? tokens['ki-state-layer-pressed'] : undefined,
        outlineColor: focused || pressed ? tokens['ki-focus-ring-color'] : undefined,
        outlineWidth: focused || pressed ? tokens['ki-focus-ring-width'] : undefined,
        outlineOffset: focused || pressed ? tokens['ki-focus-ring-offset'] : undefined,
      })}
    >
      {children ?? (
        <Text
          style={{
            color: tokens['ki-breadcrumb-menu-fg'],
            fontSize: tokens['ki-typography-size-body'],
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function KiBreadcrumb(props: KiBreadcrumbProps) {
  const { children, closeLabel, label, maxItems, moreLabel, testID } =
    resolveKiBreadcrumbProps(props);
  const { direction, tokens } = useComponentTheme('ki-breadcrumb');
  const localized = useLocalizer('ki-breadcrumb');
  const items = Children.toArray(children).filter(
    (child): child is ReactElement<KiBreadcrumbItemProps> =>
      isValidElement(child) &&
      typeof child.type === 'function' &&
      Object.hasOwn(child.type, breadcrumbItem),
  );
  const range = getCollapsedRange(items.length, maxItems);
  const collapsed = range ? selectBreadcrumbOverflow(items, range) : [];
  const overflow = collapsed.length > 0;
  const [open, setOpen] = useState(false);
  const opener = useRef<OverlayFocusTarget>(null);
  const name = formatMoreLabel(localized('moreLabel', moreLabel), collapsed.length);
  const firstLink = findFocusableIndex(
    collapsed,
    0,
    1,
    (item) => item.props.href !== undefined || item.props.onClick !== undefined,
  );
  const levelStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: tokens['ki-breadcrumb-gap'],
  } as const;
  const separatorSize = tokens['ki-breadcrumb-separator-size'];
  const stroke = tokens['ki-breadcrumb-separator-stroke'];
  const separatorHeight = separatorSize * Math.SQRT2;
  const inset = stroke / 2;
  const start = direction === 'rtl' ? separatorSize - inset : inset;
  const end = separatorSize - start;
  const separator = (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: separatorSize, height: separatorHeight }}
    >
      <Svg width={separatorSize} height={separatorHeight}>
        <Polyline
          points={`${String(start)},${String(inset)} ${String(end)},${String(separatorHeight / 2)} ${String(start)},${String(separatorHeight - inset)}`}
          stroke={tokens['ki-breadcrumb-separator']}
          strokeWidth={stroke}
          fill="none"
        />
      </Svg>
    </View>
  );
  const dismiss = () => {
    setOpen(false);
  };

  function level(item: ReactElement<KiBreadcrumbItemProps>, index: number) {
    return (
      <View key={item.key ?? index} style={levelStyle}>
        {index > 0 && separator}
        <BreadcrumbItemContext.Provider value={{ current: index === items.length - 1 }}>
          {item}
        </BreadcrumbItemContext.Provider>
      </View>
    );
  }

  if (open && !overflow) setOpen(false);
  return (
    <View testID={testID} style={{ direction, backgroundColor: tokens['ki-breadcrumb-bg'] }}>
      <NavigationName label={localized('label', label)} role="group" />
      <View
        style={{
          direction,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: tokens['ki-breadcrumb-gap'],
        }}
      >
        {(range ? items.slice(0, range.start) : items).map(level)}
        {overflow && (
          <View style={levelStyle}>
            {separator}
            <BreadcrumbAction
              label={name}
              expanded={open}
              controlRef={opener}
              activate={() => {
                setOpen(true);
              }}
            >
              <DecorativeGlyph
                name="more-horizontal"
                size={tokens['ki-breadcrumb-glyph-size']}
                ink={tokens['ki-breadcrumb-fg']}
                strokeWidth={tokens['ki-glyph-stroke-width']}
              />
            </BreadcrumbAction>
          </View>
        )}
        {range && items.slice(range.end).map((item, index) => level(item, index + range.end))}
      </View>
      <OverlayModal
        present={open && overflow}
        label={name}
        onEscape={dismiss}
        onScrim={dismiss}
        openerRef={opener}
      >
        {(entry, panel) => (
          <View
            pointerEvents="box-none"
            style={{
              flex: 1,
              justifyContent: 'center',
              paddingInline: tokens['ki-breadcrumb-menu-padding'],
            }}
          >
            <View
              ref={panel}
              collapsable={false}
              style={{
                direction,
                flexShrink: 1,
                maxHeight: tokens['ki-breadcrumb-menu-max-block-size'],
                backgroundColor: tokens['ki-breadcrumb-menu-bg'],
                borderRadius: tokens['ki-breadcrumb-menu-radius'],
                padding: tokens['ki-breadcrumb-menu-padding'],
                boxShadow: [...tokens['ki-breadcrumb-menu-shadow']],
              }}
            >
              <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
                {collapsed.map((item, index) => (
                  <BreadcrumbItemContext.Provider
                    key={item.key ?? index}
                    value={{
                      current: false,
                      inModal: true,
                      dismiss,
                      ...(firstLink === index && { entry }),
                    }}
                  >
                    {item}
                  </BreadcrumbItemContext.Provider>
                ))}
              </ScrollView>
              <BreadcrumbAction
                controlRef={firstLink < 0 ? entry : undefined}
                label={localized('closeLabel', closeLabel)}
                activate={dismiss}
              />
            </View>
          </View>
        )}
      </OverlayModal>
    </View>
  );
}
