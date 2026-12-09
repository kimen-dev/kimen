import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';

import { closeOpenDisclosures, reconcileOpenDisclosure } from '#kimen-shared/disclosure-state';
import type { DisclosureState } from '#kimen-shared/disclosure-state';
import { use, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, Pressable, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { disclosureActions } from './disclosure-actions.js';
import { DisclosureGroup, namedDisclosures, registerNamedDisclosure } from './disclosure-group.js';
import { resolveKiDetailsProps } from './generated/ki-details.js';
import type { KiDetailsProps } from './generated/ki-details.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { textSegments } from './text-segments.js';
import { disabledAndroidFocus } from './navigation-accessibility.js';
import { gradientPaint } from './gradient-paint.js';
import { usePointerHover } from './pointer-hover.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiDetailsProps, KiDetailsToggleDetail } from './generated/ki-details.js';

export function KiDetails(props: KiDetailsProps): ReactElement {
  const { children, disabled, name, onKiToggle, open, provided, summary, summarySlot, testID } =
    resolveKiDetailsProps(props);
  const { direction, tokens, boldText } = useComponentTheme('ki-details', 'ki-icon');
  const { scope } = useThemeContext();
  const group = use(DisclosureGroup);
  const [expanded, setExpanded] = useState(open);
  const [focused, setFocused] = useState(false);
  const { hovered, pointer } = usePointerHover();
  const current = useRef(open);
  const committed = useRef(open);
  const notification = useRef<boolean | undefined>(undefined);
  const authoredOpen = provided.open ? open : undefined;
  const previousOpen = useRef(authoredOpen);
  const initialized = useRef(false);
  const [member] = useState<DisclosureState>(() => ({
    isOpen: () => current.current,
    close(initializing) {
      current.current = false;
      notification.current = initializing ? undefined : false;
      setExpanded(false);
    },
  }));

  const groupMembers = group?.members;
  const memberKey = group?.memberKey;
  function* peers(includeAccordion = true): Iterable<DisclosureState> {
    for (const peer of includeAccordion && group?.exclusive ? group.members.values() : []) {
      if (peer !== member) yield peer;
    }
    for (const peer of namedDisclosures(scope, name) ?? []) {
      if (peer !== member) yield peer;
    }
  }

  useLayoutEffect(() => {
    const unregister = registerNamedDisclosure(scope, name, member);
    if (memberKey !== undefined) groupMembers?.set(memberKey, member);
    reconcileOpenDisclosure(member, peers(!group?.reconciling), !initialized.current);
    return () => {
      unregister?.();
      if (memberKey !== undefined) groupMembers?.delete(memberKey);
    };
  }, [groupMembers, member, memberKey, name, scope]);

  useLayoutEffect(() => {
    initialized.current = true;
    if (previousOpen.current !== authoredOpen) {
      previousOpen.current = authoredOpen;
      if (authoredOpen !== undefined) {
        notification.current = undefined;
        current.current = authoredOpen;
        setExpanded(authoredOpen);
        if (authoredOpen) closeOpenDisclosures(peers(!group?.reconciling));
      }
    }

    const changed = committed.current !== expanded;
    committed.current = expanded;
    if (current.current !== expanded) return;
    const reported = notification.current;
    notification.current = undefined;
    if (changed && reported === expanded) onKiToggle?.({ open: expanded });
  });

  function requestOpen(next: boolean): void {
    if (disabled || next === current.current) return;
    current.current = next;
    notification.current = next;
    setExpanded(next);
    if (next) closeOpenDisclosures(peers());
  }

  function activate() {
    requestOpen(!current.current);
  }

  const target = tokens['ki-layout-touch-target'];
  const border = group === null ? tokens['ki-details-border-width'] : undefined;
  const scale = tokens['ki-density-space-scale'];
  const padding = tokens['ki-details-padding'] * scale;
  const ink = disabled ? tokens['ki-details-disabled-fg'] : tokens['ki-details-fg'];
  const hover = hovered && !disabled;
  const summaryInk = hover ? tokens['ki-details-summary-hover-fg'] : ink;
  const fallbackSummary = summarySlot ?? summary;
  const summaryStyle: ViewStyle = {
    direction,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: target,
    minWidth: target,
    gap: padding,
    paddingInline: padding,
    paddingBlock: tokens['ki-details-summary-padding-block'] * scale,
  };

  const summaryContent = (
    <>
      <View style={{ flexShrink: 1 }}>
        {textSegments(fallbackSummary, {
          color: summaryInk,
          fontFamily: tokens['ki-typography-family-body'],
          fontSize: tokens['ki-typography-size-body-1'],
          lineHeight: tokens['ki-typography-line-height-body-1'],
          fontWeight: boldText
            ? tokens['ki-typography-weight-body-bold']
            : tokens['ki-typography-weight-body-medium'],
        })}
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <GlyphPresentationContext.Provider
          value={{ color: summaryInk, size: tokens['ki-icon-size-md'] }}
        >
          <KiIcon name={expanded ? 'chevron-up' : 'chevron-down'} />
        </GlyphPresentationContext.Provider>
      </View>
    </>
  );

  // A fresh Android host clears the expanded tag that React Native retains on an existing view.

  return (
    <View
      testID={testID}
      style={{
        direction,
        backgroundColor: tokens['ki-details-bg'],
        experimental_backgroundImage: gradientPaint(tokens['ki-details-bg-image'], ink),
        borderColor: tokens['ki-details-border'],
        borderWidth: border,
        minWidth: border === undefined ? target : target + border * 2,
        borderRadius: group === null ? tokens['ki-details-radius'] : undefined,
        overflow: 'hidden',
      }}
    >
      {disabled && Platform.OS === 'android' ? (
        <View
          {...disabledAndroidFocus(disabled)}
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          style={summaryStyle}
        >
          {summaryContent}
        </View>
      ) : (
        <Pressable
          {...pointer}
          accessibilityRole="button"
          accessibilityState={{ disabled, expanded }}
          disabled={disabled}
          focusable={!disabled}
          {...disclosureActions(expanded, disabled, requestOpen)}
          onAccessibilityTap={activate}
          onPress={activate}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          style={({ pressed }) => ({
            ...summaryStyle,
            backgroundColor:
              pressed && !disabled
                ? tokens['ki-state-layer-pressed']
                : hover
                  ? tokens['ki-details-summary-hover-bg']
                  : undefined,
            outlineColor: focused && !disabled ? tokens['ki-focus-ring-color'] : undefined,
            outlineWidth: focused && !disabled ? tokens['ki-focus-ring-width'] : undefined,
            outlineOffset: -tokens['ki-focus-ring-width'],
            outlineStyle: 'solid',
          })}
        >
          {summaryContent}
        </Pressable>
      )}
      <View
        accessibilityElementsHidden={!expanded}
        importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
        style={{
          display: expanded ? 'flex' : 'none',
          paddingInline: padding,
          paddingBlockStart: tokens['ki-details-body-padding-block-start'] * scale,
          paddingBlockEnd: padding,
          backgroundColor: tokens['ki-details-body-bg'],
        }}
      >
        <DisclosureGroup.Provider value={null}>
          {textSegments(children, {
            color: tokens['ki-details-body-fg'],
            fontFamily: tokens['ki-typography-family-body'],
            fontSize: tokens['ki-typography-size-body-1'],
            lineHeight: tokens['ki-typography-line-height-para'],
            fontWeight: tokens['ki-typography-weight-body-normal'],
          })}
        </DisclosureGroup.Provider>
      </View>
    </View>
  );
}

canonicalGenUiViews.set(KiDetails, 'ki-details');
