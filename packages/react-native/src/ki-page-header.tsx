import { useState } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { resolveKiPageHeaderProps } from './generated/ki-page-header.js';
import type { KiPageHeaderProps } from './generated/ki-page-header.js';
import { textSegments } from './text-segments.js';
import { useComponentTheme } from './theme-context.js';

export type { KiPageHeaderProps } from './generated/ki-page-header.js';

export function KiPageHeader(props: KiPageHeaderProps): ReactElement {
  const { actions, breadcrumb, description, heading, meta, tabs, testID } =
    resolveKiPageHeaderProps(props);
  const { tokens, direction, boldText, fontScale } = useComponentTheme('ki-page-header');
  const [width, setWidth] = useState(0);
  const sectionGap = tokens['ki-page-header-section-gap'];
  const actionLayout = {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens['ki-page-header-action-gap'],
  } as const;
  const detailText = {
    color: tokens['ki-page-header-detail-fg'],
    fontFamily: tokens['ki-typography-family-body'],
    fontSize: tokens['ki-typography-size-body-1'],
    lineHeight: tokens['ki-typography-line-height-body-1'],
  };
  const stacked = width < tokens['ki-page-header-stack-breakpoint'];
  const titleMinimum = Math.min(width, tokens['ki-layout-spacing-26xl'] * Math.max(fontScale, 1));

  return (
    <View
      testID={testID}
      style={{ direction, gap: sectionGap }}
      onLayout={({ nativeEvent }) => {
        setWidth(nativeEvent.layout.width);
      }}
    >
      {textSegments(breadcrumb, detailText)}
      <View
        style={{
          flexDirection: stacked ? 'column' : 'row',
          flexWrap: stacked ? 'nowrap' : 'wrap',
          gap: sectionGap,
          alignItems: 'flex-start',
        }}
      >
        <View
          style={{
            flexGrow: stacked ? undefined : 1,
            flexShrink: 1,
            minWidth: stacked ? undefined : titleMinimum,
          }}
        >
          {!!heading && (
            <Text
              accessibilityRole="header"
              style={{
                color: tokens['ki-page-header-heading-fg'],
                fontFamily: tokens['ki-page-header-heading-family'],
                fontSize: tokens['ki-page-header-heading-size'],
                fontWeight: boldText
                  ? tokens['ki-typography-weight-body-bold']
                  : tokens['ki-page-header-heading-weight'],
                lineHeight: tokens['ki-page-header-heading-leading'],
              }}
            >
              {heading}
            </Text>
          )}
          {!!description && (
            <Text
              style={{
                ...detailText,
                fontWeight:
                  tokens[
                    boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-normal'
                  ],
                marginBlockStart: tokens['ki-layout-spacing-xxs'],
              }}
            >
              {description}
            </Text>
          )}
        </View>
        {actions != null && (
          <View style={[actionLayout, { flexShrink: 1, maxWidth: width > 0 ? width : undefined }]}>
            {textSegments(actions, detailText)}
          </View>
        )}
      </View>
      {meta != null && <View style={actionLayout}>{textSegments(meta, detailText)}</View>}
      {textSegments(tabs, detailText)}
    </View>
  );
}
