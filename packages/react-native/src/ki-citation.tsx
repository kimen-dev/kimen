import { citationDisclosureOpen } from '#kimen-shared/ki-citation-disclosure';
import { formatSourceLabel, orderSources } from '#kimen-shared/sources-model';
import { useState } from 'react';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { sourceFields } from './ai-source.js';
import { CitationPopover } from './citation-popover.js';
import { resolveKiCitationProps } from './generated/ki-citation.js';
import type { KiCitationProps } from './generated/ki-citation.js';
import { inlineAnchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import { useLocalizer } from './locale-text.js';
import { usePointerHover } from './pointer-hover.js';
import { navigateNative } from './navigation.js';
import { OverlayAction } from './overlay-content.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiCitationProps } from './generated/ki-citation.js';

const defaults = resolveKiCitationProps({ citationRef: '' });

export function KiCitation(props: KiCitationProps) {
  const resolved = resolveKiCitationProps(props);
  const localized = useLocalizer('ki-citation');
  const { direction, tokens, typography } = useComponentTheme('ki-sources', 'ki-popover');
  const { route } = useThemeContext();
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const { hovered, pointer, clearHover } = usePointerHover();
  const window = useWindowDimensions();
  const declared = (resolved.citationSources ?? []).flatMap(({ id, ...data }) => {
    const fields = sourceFields(data);
    return id && fields ? [{ id, fields }] : [];
  });
  const ordered = orderSources(declared, resolved.citationOrder ?? []);
  const index = ordered.findIndex(({ id }) => id === resolved.citationRef);
  const source = ordered[index]?.fields;
  const reference = source && resolved.citationRef;
  const [previousReference, setPreviousReference] = useState(reference);
  if (previousReference !== reference) {
    setPreviousReference(reference);
    setOpen(false);
    setPressed(false);
    if (!source) setFocused(false);
  }
  const visible = citationDisclosureOpen(Boolean(reference), open);
  const previewing = citationDisclosureOpen(Boolean(reference), hovered && !visible);
  const anchor = useMeasuredFrame(previewing);
  const preview = usePanelLayout(previewing);
  const zero = tokens['ki-layout-spacing-zero'];
  const position =
    anchor.frame && preview.panel
      ? inlineAnchorPosition(
          anchor.frame,
          preview.panel,
          { ...window, x: zero, y: zero },
          'top',
          direction,
          tokens['ki-popover-gap'],
        )
      : undefined;
  if (!source) return null;
  const { title, domain, destination, snippet } = source;
  const number = String(index + 1);
  const label = formatSourceLabel(
    localized('labelTemplate', resolved.labelTemplate || defaults.labelTemplate),
    {
      number,
      title,
    },
  );
  const target = tokens['ki-control-size-touch'];
  const color = tokens[hovered && !pressed ? 'ki-citation-hover-fg' : 'ki-citation-fg'];
  const marker = tokens[hovered && !pressed ? 'ki-citation-hover-bg' : 'ki-citation-bg'];
  const panelInk = tokens['ki-popover-fg'];
  const sourceText = { ...typography['body-1'], color: panelInk };
  const radius = tokens['ki-citation-radius'];
  return (
    <View
      testID={resolved.testID}
      collapsable={false}
      ref={anchor.ref}
      onLayout={anchor.measure}
      pointerEvents="box-none"
      style={{ direction, alignSelf: 'flex-start' }}
    >
      <CitationPopover
        open={visible}
        setOpen={(next) => {
          if (next) clearHover();
          setOpen(next);
        }}
        label={label}
        closeLabel={localized('closeLabel', resolved.closeLabel)}
        trigger={
          <Pressable
            {...pointer}
            accessibilityRole="button"
            accessibilityLabel={label}
            focusable
            onAccessibilityTap={Platform.OS === 'ios' ? () => undefined : undefined}
            onPressIn={() => {
              setPressed(true);
            }}
            onPressOut={() => {
              setPressed(false);
            }}
            onFocus={() => {
              setFocused(true);
            }}
            onBlur={() => {
              setFocused(false);
            }}
            style={{
              direction,
              alignSelf: 'flex-start',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: target,
              minHeight: target,
              borderRadius: radius,
              outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
              outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
              outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
            }}
          >
            <Text
              style={{
                ...typography['caption-2'],
                fontWeight: tokens['ki-typography-weight-body-semibold'],
                color,
                borderRadius: radius,
                minWidth: tokens['ki-citation-size'],
                minHeight: tokens['ki-citation-size'],
                backgroundColor: marker,
                paddingHorizontal: tokens['ki-citation-padding'],
                borderWidth: tokens['ki-outline-hairline-width'],
                borderColor: pressed ? color : marker,
                textDecorationLine: 'underline',
                textAlign: 'center',
              }}
            >
              {number}
            </Text>
          </Pressable>
        }
      >
        <View style={{ gap: tokens['ki-layout-spacing-xs'] }}>
          {destination ? (
            <OverlayAction
              role="link"
              label={title}
              color={panelInk}
              size={target}
              onPress={() => {
                navigateNative(destination, route);
                setOpen(false);
              }}
              style={{
                alignSelf: 'flex-start',
                paddingHorizontal: tokens['ki-layout-spacing-zero'],
              }}
              pressOutline={panelInk}
            >
              <Text style={{ ...sourceText, textDecorationLine: 'underline' }}>{title}</Text>
            </OverlayAction>
          ) : (
            <Text style={sourceText}>{title}</Text>
          )}
          {domain ? <Text style={sourceText}>{domain}</Text> : null}
          {snippet ? <Text style={sourceText}>{snippet}</Text> : null}
        </View>
      </CitationPopover>
      {previewing && (
        <View
          onLayout={preview.onLayout}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: position?.y ?? zero,
            start: position?.start ?? zero,
            opacity: position ? undefined : zero,
            maxWidth: Math.min(window.width, tokens['ki-citation-preview-max-inline-size']),
            padding: tokens['ki-citation-preview-padding'],
            borderRadius: tokens['ki-citation-preview-radius'],
            borderColor: tokens['ki-citation-preview-border'],
            borderWidth: tokens['ki-citation-preview-border-width'],
            backgroundColor: tokens['ki-citation-preview-bg'],
            boxShadow: [...tokens['ki-citation-preview-shadow']],
          }}
        >
          <Text style={{ ...typography['body-1'], color: tokens['ki-citation-preview-fg'] }}>
            {title}
          </Text>
          {domain && (
            <Text style={{ ...typography['body-1'], color: tokens['ki-citation-preview-fg'] }}>
              {domain}
            </Text>
          )}
          {snippet && (
            <Text style={{ ...typography['body-1'], color: tokens['ki-citation-preview-fg'] }}>
              {snippet}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
