import { formatSourceLabel, orderSources } from '#kimen-shared/sources-model';
import { isValidElement } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-up';

import { contentItems } from './ai-content.js';
import { DisclosureAction, DisclosureBody, useDisclosure } from './ai-disclosure.js';
import { sourceFields, SourceEntry } from './ai-source.js';
import { resolveKiSourcesProps } from './generated/ki-sources.js';
import { useLocalizer } from './locale-text.js';
import type { KiSourcesProps } from './generated/ki-sources.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { KiIcon } from './ki-icon.js';
import { KiSource } from './ki-source.js';
import type { KiSourceProps } from './ki-source.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSourcesProps } from './generated/ki-sources.js';

const defaults = resolveKiSourcesProps({});

export function KiSources(props: KiSourcesProps): ReactElement | null {
  const resolved = resolveKiSourcesProps(props);
  const localized = useLocalizer('ki-sources');
  const { tokens, typography, direction, reducedMotion } = useComponentTheme(
    'ki-sources',
    'ki-icon',
  );
  const [open, toggle, setOpen] = useDisclosure(props.open, resolved.open);
  const declared = contentItems(resolved.children).flatMap((element, index) => {
    if (!isValidElement<KiSourceProps>(element) || element.type !== KiSource) return [];
    const fields = sourceFields(element.props);
    if (!fields) return [];
    return [
      {
        id: element.props.sourceId?.trim()
          ? `source:${element.props.sourceId}`
          : `position:${String(index)}`,
        element,
        fields,
      },
    ];
  });
  const ordered = orderSources(declared, []);
  const count = ordered.length;
  if (count === 0) return null;
  const template =
    count === 1
      ? localized('sourceCountLabel', resolved.sourceCountLabel) || defaults.sourceCountLabel
      : localized('sourcesCountLabel', resolved.sourcesCountLabel) || defaults.sourcesCountLabel;
  const label = formatSourceLabel(template, { count: String(count) });
  const fg = tokens['ki-sources-summary-fg'];
  const scale = tokens['ki-sources-summary-pressed-scale'];

  return (
    <View testID={resolved.testID} style={{ direction, gap: tokens['ki-sources-list-gap'] }}>
      <DisclosureAction
        label={label}
        expanded={open}
        onExpandedChange={setOpen}
        onActivate={toggle}
        style={{
          alignSelf: 'flex-start',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignContent: 'center',
          gap: tokens['ki-sources-summary-gap'],
          paddingHorizontal: tokens['ki-sources-summary-padding-inline'],
          minHeight: Math.max(tokens['ki-control-size-touch'], tokens['ki-sources-summary-height']),
          borderColor: tokens['ki-sources-summary-border'],
          borderWidth: tokens['ki-sources-summary-border-width'],
          borderRadius: tokens['ki-sources-summary-radius'],
        }}
        hoverOverlay={tokens['ki-sources-summary-hover-overlay']}
        paint={(pressed, hovered) => ({
          backgroundColor:
            (hovered ? tokens['ki-sources-summary-hover-bg'] : null) ??
            tokens['ki-sources-summary-bg'],
          transform: pressed && !reducedMotion && scale !== null ? [{ scale }] : undefined,
        })}
      >
        <Text
          style={{
            ...typography['body-1'],
            color: fg,
            flexShrink: 1,
            paddingHorizontal: tokens['ki-sources-summary-label-padding-inline'],
            fontSize: tokens['ki-sources-summary-font-size'],
            fontWeight: tokens['ki-sources-summary-font-weight'] ?? typography['body-1'].fontWeight,
          }}
        >
          {label}
        </Text>
        <GlyphPresentationContext.Provider
          value={{ size: tokens['ki-sources-summary-chevron-size'], color: fg }}
        >
          <KiIcon name={open ? 'chevron-up' : 'chevron-down'} />
        </GlyphPresentationContext.Provider>
      </DisclosureAction>
      <DisclosureBody
        open={open}
        accessibilityRole="list"
        style={{
          gap: tokens['ki-sources-list-gap'],
          maxWidth: tokens['ki-sources-max-inline-size'],
        }}
      >
        {ordered.map(({ id, element, fields }, index) => (
          <SourceEntry.Provider key={id} value={{ fields, number: index + 1 }}>
            {element}
          </SourceEntry.Provider>
        ))}
      </DisclosureBody>
    </View>
  );
}
