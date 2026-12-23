import '#kimen-glyph/check';
import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';
import '#kimen-glyph/minus';

import { use, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { AccessibilityActionEvent } from 'react-native';
import { canonicalGenUiViews } from './genui-registry.js';
import { passiveAccessibility } from './passive-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { feedbackText } from './feedback-announcement.js';
import { resolveKiTreeItemProps } from './generated/ki-tree-item.js';
import type { KiTreeItemProps } from './generated/ki-tree-item.js';
import { KiSpinner } from './ki-spinner.js';
import { useLocalizer } from './locale-text.js';
import { navigateNative } from './navigation.js';
import { disabledAndroidFocus } from './navigation-accessibility.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';
import { TreeItemContext, treeItem } from './tree-item-context.js';

export type { KiTreeItemProps } from './generated/ki-tree-item.js';

export function KiTreeItem(props: KiTreeItemProps) {
  const {
    accessibilityLabel,
    children,
    collapseLabel,
    copyAction,
    disabled,
    end,
    expandLabel,
    href,
    iconName,
    levelLabel,
    loadingLabel,
    moveDownLabel,
    moveInLabel,
    moveOutLabel,
    moveUpLabel,
    selectLabel,
    testID,
  } = resolveKiTreeItemProps(props);
  const localized = useLocalizer('ki-tree-item');
  const row = use(TreeItemContext);
  const { route } = useThemeContext();
  const { direction, tokens } = useComponentTheme('ki-tree');
  const [focused, setFocused] = useState(false);
  const [disclosureFocus, setDisclosureFocus] = useState(false);
  const multiple = row?.mode === 'multiple';
  const selectable = row !== null && row.mode !== 'none';
  const selected = selectable && row.checked === 'true';
  const link = !selectable && href !== undefined;
  const branch = row?.branch === true;
  const action = row?.expanded ? 'collapse' : 'expand';
  const actionLabel = row?.expanded
    ? localized('collapseLabel', collapseLabel)
    : localized('expandLabel', expandLabel);
  const role = multiple ? 'checkbox' : link ? 'link' : 'button';
  const ink =
    tokens[disabled ? 'ki-tree-icon-fg' : selected ? 'ki-tree-selected-fg' : 'ki-tree-fg'];
  const target = Math.max(
    tokens['ki-layout-touch-target'],
    tokens['ki-tree-item-target'],
    tokens['ki-tree-touch-row-min'],
  );
  const boxSize = tokens['ki-tree-item-box-size'];
  const boxEdge = tokens['ki-layout-spacing-xxs'];
  // The states of ki-checkbox: ink once on, the accent tint while mixed.
  const box = disabled
    ? { borderColor: ink, backgroundColor: undefined, mark: ink }
    : row?.checked === 'true'
      ? {
          borderColor: tokens['ki-surface-primary-med-em'],
          backgroundColor: tokens['ki-surface-primary-med-em'],
          mark: tokens['ki-text-primary-on-primary'],
        }
      : row?.checked === 'mixed'
        ? {
            borderColor: tokens['ki-outline-primary-high-em'],
            backgroundColor: tokens['ki-surface-primary-tint'],
            mark: tokens['ki-text-primary-high-em'],
          }
        : {
            borderColor: tokens['ki-outline-control'],
            backgroundColor: tokens['ki-surface-s0'],
            mark: ink,
          };
  const depth = ((row?.level ?? 1) - 1) * tokens['ki-tree-indent'];
  const indentation = row
    ? Math.min(depth, Math.max(0, row.availableWidth - target * (branch ? 2 : 1)))
    : depth;
  const moveActions = {
    up: { name: 'moveUp', label: localized('moveUpLabel', moveUpLabel) },
    down: { name: 'moveDown', label: localized('moveDownLabel', moveDownLabel) },
    out: { name: 'moveOut', label: localized('moveOutLabel', moveOutLabel) },
    in: { name: 'moveIn', label: localized('moveInLabel', moveInLabel) },
  } as const;
  const actions = disabled
    ? []
    : [
        ...(branch ? [{ name: action, label: actionLabel }] : []),
        ...(selectable ? [{ name: 'select', label: localized('selectLabel', selectLabel) }] : []),
        ...(row?.moves ?? []).map((direction) => moveActions[direction]),
      ];
  // The end content describes the row. It is read as the hint, never as the name.
  const hint = end === undefined ? '' : feedbackText(end);
  const interactive = branch || selectable || link || (row?.moves.length ?? 0) > 0;
  const indicator = row?.expanded
    ? 'chevron-down'
    : direction === 'rtl'
      ? 'chevron-left'
      : 'chevron-right';

  function disclose(expanded: boolean) {
    if (!disabled && branch) row.disclose(expanded);
  }
  function activate() {
    if (disabled) return;
    if (selectable) row.select();
    else if (link) navigateNative(href, route);
    else disclose(!row?.expanded);
  }
  function accessibilityAction({ nativeEvent }: AccessibilityActionEvent) {
    if (nativeEvent.actionName === action) disclose(action === 'expand');
    if (nativeEvent.actionName === 'select' && selectable) activate();
    const moved = (row?.moves ?? []).find(
      (direction) => moveActions[direction].name === nativeEvent.actionName,
    );
    if (moved) row?.move(moved);
  }

  return (
    <View testID={testID} style={{ direction }}>
      <View
        style={{
          direction,
          flexDirection: 'row',
          paddingStart: indentation,
          backgroundColor: selected ? tokens['ki-tree-selected-bg'] : undefined,
          borderRadius: tokens['ki-tree-item-radius'],
        }}
      >
        {branch && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            accessible={false}
            importantForAccessibility="no"
            focusable={!disabled}
            disabled={disabled}
            onPress={() => {
              disclose(!row.expanded);
            }}
            onFocus={() => {
              setDisclosureFocus(true);
            }}
            onBlur={() => {
              setDisclosureFocus(false);
            }}
            style={({ pressed }) => ({
              minWidth: target,
              minHeight: target,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: tokens['ki-tree-item-radius'],
              outlineColor: disclosureFocus || pressed ? tokens['ki-focus-ring-color'] : undefined,
              outlineWidth: disclosureFocus || pressed ? tokens['ki-focus-ring-width'] : undefined,
              outlineOffset:
                disclosureFocus || pressed ? tokens['ki-focus-ring-offset'] : undefined,
            })}
          >
            <DecorativeGlyph
              name={indicator}
              ink={ink}
              size={boxSize}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          </Pressable>
        )}
        <Pressable
          {...(interactive ? disabledAndroidFocus(disabled) : passiveAccessibility())}
          accessibilityRole={interactive ? role : 'text'}
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={hint || undefined}
          accessibilityState={{
            disabled,
            expanded: branch ? row.expanded : undefined,
            selected: selectable && !multiple ? selected : undefined,
            checked: multiple ? (row.checked === 'mixed' ? 'mixed' : selected) : undefined,
          }}
          accessibilityValue={{
            text: localized('levelLabel', levelLabel).replaceAll(
              '{level}',
              String(row?.level ?? 1),
            ),
          }}
          accessibilityActions={actions}
          onAccessibilityAction={accessibilityAction}
          disabled={disabled || !interactive}
          onPress={interactive ? activate : undefined}
          onAccessibilityTap={interactive ? activate : undefined}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: 'row',
            flexWrap: 'wrap',
            minWidth: target,
            minHeight: target,
            gap: tokens[multiple ? 'ki-tree-item-checkbox-gap' : 'ki-tree-item-gap'],
            paddingInline: tokens['ki-tree-item-padding'],
            alignItems: 'center',
            alignContent: 'center',
            borderRadius: tokens['ki-tree-item-radius'],
            outlineColor: focused || pressed ? tokens['ki-focus-ring-color'] : undefined,
            outlineWidth: focused || pressed ? tokens['ki-focus-ring-width'] : undefined,
            outlineOffset: focused || pressed ? tokens['ki-focus-ring-offset'] : undefined,
          })}
        >
          {multiple && (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                width: boxSize,
                height: boxSize,
                borderRadius: tokens['ki-tree-item-box-radius'],
                borderColor: box.borderColor,
                backgroundColor: box.backgroundColor,
                borderWidth: boxEdge,
              }}
            >
              {row.checked !== 'false' && (
                <DecorativeGlyph
                  name={selected ? 'check' : 'minus'}
                  ink={box.mark}
                  size={boxSize - 2 * boxEdge}
                  strokeWidth={tokens['ki-glyph-stroke-width']}
                />
              )}
            </View>
          )}
          {iconName && (
            <DecorativeGlyph
              name={iconName}
              ink={ink}
              size={boxSize}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          )}
          <View style={{ flexShrink: 1 }}>
            <OverlayContent
              style={{
                color: ink,
                fontSize: tokens['ki-typography-size-body'],
                fontWeight: selected ? tokens['ki-typography-weight-body-medium'] : undefined,
              }}
            >
              {row ? row.label : children}
            </OverlayContent>
          </View>
          {end !== undefined && (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ marginStart: 'auto', flexShrink: 0 }}
            >
              <OverlayContent style={{ color: ink, fontSize: tokens['ki-typography-size-body'] }}>
                {end}
              </OverlayContent>
            </View>
          )}
        </Pressable>
        {copyAction}
      </View>
      {row?.loading && (
        <View style={{ marginStart: indentation + target }}>
          <KiSpinner size="sm" showLabel label={localized('loadingLabel', loadingLabel)} />
        </View>
      )}
    </View>
  );
}

Object.defineProperty(KiTreeItem, treeItem, { value: true });

canonicalGenUiViews.set(KiTreeItem, 'ki-tree-item');
