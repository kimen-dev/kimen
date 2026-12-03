import { citationDisclosureOpen } from '#kimen-shared/ki-citation-disclosure';
import { formatSourceLabel, orderSources } from '#kimen-shared/sources-model';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { DisclosureAction } from './ai-disclosure.js';
import { sourceFields } from './ai-source.js';
import { resolveKiCitationProps } from './generated/ki-citation.js';
import type { KiCitationProps } from './generated/ki-citation.js';
import { DisclosurePopover } from './popover-disclosure.js';
import { navigateNative } from './navigation.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiCitationProps } from './generated/ki-citation.js';

const defaults = resolveKiCitationProps({ citationRef: '' });

export function KiCitation(props: KiCitationProps) {
  const resolved = resolveKiCitationProps(props);
  const { direction, tokens, typography } = useComponentTheme('ki-sources', 'ki-popover');
  const { route } = useThemeContext();
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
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
  if (!source) return null;
  const { title, domain, destination, snippet } = source;
  const number = String(index + 1);
  const label = formatSourceLabel(resolved.labelTemplate || defaults.labelTemplate, {
    number,
    title,
  });
  const target = tokens['ki-control-size-touch'];
  const color = tokens['ki-citation-fg'];
  const panelInk = tokens['ki-popover-fg'];
  const sourceText = { ...typography['body-1'], color: panelInk };
  const radius = tokens['ki-citation-radius'];
  return (
    <DisclosurePopover
      open={visible}
      placement="top"
      arrow={false}
      label={label}
      closeLabel={resolved.closeLabel}
      onKiOpen={() => {
        setOpen(true);
      }}
      onClosed={() => {
        setOpen(false);
      }}
      for={
        <Pressable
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
              ...typography['caption-1'],
              color,
              borderRadius: radius,
              minWidth: tokens['ki-citation-size'],
              minHeight: tokens['ki-citation-size'],
              backgroundColor: tokens['ki-citation-bg'],
              paddingHorizontal: tokens['ki-citation-padding'],
              borderWidth: tokens['ki-outline-hairline-width'],
              borderColor: pressed ? color : tokens['ki-citation-bg'],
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
          <DisclosureAction
            role="link"
            label={title}
            onActivate={() => {
              navigateNative(destination, route);
              setOpen(false);
            }}
            style={{ alignSelf: 'flex-start' }}
            paint={(held) => ({
              backgroundColor: held ? tokens['ki-state-layer-pressed'] : undefined,
              outlineColor: held ? panelInk : undefined,
              outlineWidth: held ? tokens['ki-outline-hairline-width'] : undefined,
            })}
          >
            <Text style={{ ...sourceText, textDecorationLine: 'underline' }}>{title}</Text>
          </DisclosureAction>
        ) : (
          <Text style={sourceText}>{title}</Text>
        )}
        {domain ? <Text style={sourceText}>{domain}</Text> : null}
        {snippet ? <Text style={sourceText}>{snippet}</Text> : null}
      </View>
    </DisclosurePopover>
  );
}
