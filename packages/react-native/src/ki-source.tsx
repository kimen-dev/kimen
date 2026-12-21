import { use } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { DisclosureAction } from './ai-disclosure.js';
import { sourceFields, SourceEntry } from './ai-source.js';
import { resolveKiSourceProps } from './generated/ki-source.js';
import type { KiSourceProps } from './generated/ki-source.js';
import { dispatchNativeLink } from './navigation.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiSourceProps } from './generated/ki-source.js';

export function KiSource(props: KiSourceProps): ReactElement | null {
  const resolved = resolveKiSourceProps(props);
  const { number, fields = sourceFields(resolved) } = use(SourceEntry) ?? {};
  const { route } = useThemeContext();
  const { direction, typography, tokens } = useComponentTheme('ki-source', 'ki-sources');
  if (!fields) return null;
  const { title, snippet, destination, domain } = fields;
  const details = [domain, snippet].filter(Boolean).join(' · ');
  const fg = tokens['ki-source-card-fg'];
  const gap = tokens['ki-layout-spacing-xs'];
  const surface = {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    direction,
    gap,
    padding: tokens['ki-source-card-padding'],
    backgroundColor: tokens['ki-source-card-bg'],
    borderColor: tokens['ki-source-card-border'],
    borderWidth: tokens['ki-source-card-border-width'],
    borderRadius: tokens['ki-source-card-radius'],
  } as const;

  const content = (
    <>
      {number !== undefined && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: tokens['ki-source-number-size'],
            minHeight: tokens['ki-source-number-size'],
            borderRadius: tokens['ki-source-number-radius'],
            backgroundColor: tokens['ki-source-number-bg'],
          }}
        >
          <Text
            style={{
              ...typography['caption-2'],
              fontWeight: tokens['ki-typography-weight-body-semibold'],
              color: tokens['ki-source-number-fg'],
            }}
          >
            {number}
          </Text>
        </View>
      )}
      <View style={{ flexShrink: 1 }}>
        <Text
          style={{
            ...typography['body-1'],
            fontWeight: tokens['ki-typography-weight-body-medium'],
            color: fg,
          }}
        >
          {title}
        </Text>
        {domain && <Text style={{ ...typography['caption-2'], color: fg }}>{domain}</Text>}
        {snippet && <Text style={{ ...typography['caption-2'], color: fg }}>{snippet}</Text>}
      </View>
    </>
  );

  return destination === undefined ? (
    <View testID={resolved.testID} style={surface}>
      {content}
    </View>
  ) : (
    <DisclosureAction
      testID={resolved.testID}
      role="link"
      label={title}
      hint={details || undefined}
      style={surface}
      onActivate={() => {
        dispatchNativeLink(destination, domain !== undefined, route);
      }}
    >
      {content}
    </DisclosureAction>
  );
}

canonicalGenUiViews.set(KiSource, 'ki-source');
