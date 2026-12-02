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
  const [members] = useState(() => new Set<DisclosureState>());

  useLayoutEffect(() => {
    keepFirstOpenDisclosure(members, exclusive, false);
  }, [exclusive, members]);

  let directCount = 0;
  return (
    <View
      style={{
        direction,
        overflow: 'hidden',
        borderColor: tokens['ki-details-border'],
        borderWidth: tokens['ki-details-border-width'],
        borderRadius: tokens['ki-details-radius'],
      }}
    >
      {Children.map(children, (child) => {
        if (!isValidElement(child) || child.type !== KiDetails) return child;
        const divider = directCount++ > 0;
        return (
          <View
            style={{
              borderColor: tokens['ki-details-border'],
              borderTopWidth: divider ? tokens['ki-accordion-divider-width'] : undefined,
            }}
          >
            <DisclosureGroup.Provider value={{ exclusive, members }}>
              {child}
            </DisclosureGroup.Provider>
          </View>
        );
      })}
    </View>
  );
}
