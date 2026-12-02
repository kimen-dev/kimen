import { keepFirstOpenDisclosure } from '#kimen-shared/disclosure-state';
import type { DisclosureState } from '#kimen-shared/disclosure-state';
import { Children, isValidElement, useLayoutEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { DisclosureGroup } from './disclosure-group.js';
import { resolveKiAccordionProps } from './generated/ki-accordion.js';
import type { KiAccordionProps } from './generated/ki-accordion.js';
import { KiDetails } from './ki-details.js';
import { useComponentTheme } from './theme-context.js';

export type { KiAccordionProps } from './generated/ki-accordion.js';

export function KiAccordion(props: KiAccordionProps): ReactElement {
  const { children, exclusive } = resolveKiAccordionProps(props);
  const { direction, tokens } = useComponentTheme('ki-accordion', 'ki-details');
  const [members] = useState(() => new Map<string, DisclosureState>());
  const items = Children.toArray(children);

  useLayoutEffect(() => {
    if (!exclusive) return;
    const rendered = items.flatMap((item) => {
      const member = isValidElement(item) && item.key !== null ? members.get(item.key) : undefined;
      return member ? [member] : [];
    });
    keepFirstOpenDisclosure(rendered, exclusive, false);
  });

  let directCount = 0;
  return (
    <View
      style={{
        direction,
        overflow: 'hidden',
        borderColor: tokens['ki-details-border'],
        borderWidth: tokens['ki-details-border-width'],
        minWidth: tokens['ki-layout-touch-target'] + tokens['ki-details-border-width'] * 2,
        borderRadius: tokens['ki-details-radius'],
      }}
    >
      {Children.map(items, (child) => {
        if (!isValidElement(child) || child.type !== KiDetails || child.key === null) return child;
        const divider = directCount++ > 0;
        return (
          <View
            style={{
              borderColor: tokens['ki-details-border'],
              borderTopWidth: divider ? tokens['ki-accordion-divider-width'] : undefined,
            }}
          >
            <DisclosureGroup.Provider value={{ exclusive, members, memberKey: child.key }}>
              {child}
            </DisclosureGroup.Provider>
          </View>
        );
      })}
    </View>
  );
}
