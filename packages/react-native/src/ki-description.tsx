import { isValidElement, use } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Text, View } from 'react-native';

import type { TextProps } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { isAuthoredControl } from './authored-interaction.js';
import { accessibleGraphic } from './accessible-graphic.js';
import { DescriptionFlowContext } from './description-flow.js';
import { feedbackText } from './feedback-announcement.js';
import { resolveKiDescriptionProps } from './generated/ki-description.js';
import type { KiDescriptionProps } from './generated/ki-description.js';
import { OverlayContent } from './overlay-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiDescriptionProps } from './generated/ki-description.js';

function passiveText(content: ReactNode): boolean {
  return overlayTextRuns(content).every((run) => {
    if (typeof run === 'string') return true;
    const node = run.node;
    if (!isValidElement<TextProps>(node) || node.type !== Text || isAuthoredControl(node))
      return false;
    return passiveText(node.props.children);
  });
}

/** Displays a record term and value, keeping any authored value controls independently available. */
export function KiDescription(props: KiDescriptionProps): ReactElement {
  const { children, name, testID } = resolveKiDescriptionProps(props);
  const { tokens, direction, boldText } = useComponentTheme('ki-description-list');
  const { stacked, columns, compact, separator, basis } = use(DescriptionFlowContext);
  const summary = passiveText(children)
    ? [name.trim(), feedbackText(children)].filter(Boolean).join(': ')
    : undefined;
  const typography = {
    fontFamily: tokens['ki-typography-family-body'],
    fontSize: tokens['ki-list-item-primary-font-size'],
    fontWeight: boldText
      ? tokens['ki-typography-weight-body-bold']
      : tokens['ki-list-item-primary-font-weight'],
    lineHeight: tokens['ki-typography-line-height-body-1'],
  };
  const padding = compact
    ? tokens['ki-description-list-row-compact-padding']
    : tokens['ki-description-list-row-padding'];

  return (
    <View
      testID={testID}
      {...(summary ? { ...accessibleGraphic(summary), accessibilityRole: 'text' as const } : {})}
      style={{
        direction,
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'stretch' : 'baseline',
        flexBasis: basis,
        flexGrow: columns ? 1 : undefined,
        gap: stacked ? tokens['ki-layout-spacing-xxs'] : tokens['ki-description-list-row-gap'],
        paddingBlock: columns ? undefined : padding,
        borderTopWidth: separator ? tokens['ki-outline-hairline-width'] : undefined,
        borderTopColor: separator ? tokens['ki-description-list-row-divider-color'] : undefined,
      }}
    >
      <Text
        accessibilityElementsHidden={Boolean(summary)}
        importantForAccessibility={summary ? 'no-hide-descendants' : 'auto'}
        allowFontScaling
        style={{
          ...typography,
          color: tokens['ki-description-list-term-fg'],
          flex: stacked ? undefined : 1,
        }}
      >
        {name}
      </Text>
      <View
        accessibilityElementsHidden={Boolean(summary)}
        importantForAccessibility={summary ? 'no-hide-descendants' : 'auto'}
        style={{
          flex: stacked ? undefined : 3,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: tokens['ki-description-value-gap'],
        }}
      >
        <OverlayContent
          style={{ ...typography, color: tokens['ki-description-list-value-fg'], flexShrink: 1 }}
        >
          {children}
        </OverlayContent>
      </View>
    </View>
  );
}

canonicalGenUiViews.set(KiDescription, 'ki-description');
