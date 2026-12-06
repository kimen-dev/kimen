import { KiGenUiView } from '@kimen/react-native/genui';
import { KimenThemeProvider, useKimenTheme } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { Children } from 'react';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { createCatalog } from '../../../catalog/dist/register.js';
import type { CatalogEntry } from '../../../catalog/dist/validate.js';

export const tag = 'example-delivery-card';
export const definition = {
  tag,
  description: 'Shows delivery details and a confirmation control.',
  whenToUse: 'Present a delivery option.',
  whenNotToUse: 'Use plain text for a delivery status.',
  props: {
    heading: { type: 'string', required: true, description: 'Delivery heading.' },
    destination: { type: 'string', format: 'url', description: 'Delivery destination.' },
    icon: { type: 'enum', values: ['parcel'], description: 'App-owned marker.' },
  },
  slots: { '': 'Supplementary content.', label: 'Confirmation label.' },
  events: { 'delivery-confirm': 'Confirms the delivery option.' },
  actionDetails: { 'delivery-confirm': { quantity: { type: 'positive-integer' } } },
} satisfies CatalogEntry;

const result = createCatalog({ components: { [tag]: definition } });
if (!result.ok) throw new Error(JSON.stringify(result.issues));
const { catalog } = result;
const catalogEntry = catalog.components[tag];
if (catalogEntry === undefined) throw new Error('Missing delivery catalog entry.');

interface DeliveryProps {
  readonly title: string;
  readonly href?: string;
  readonly 'delivery-icon'?: string;
  readonly children?: ReactNode;
  readonly label?: ReactNode;
  readonly onConfirm?: (detail: { readonly quantity: number }) => void;
}

export function DeliveryCard({
  title,
  href,
  'delivery-icon': marker,
  children,
  label,
  onConfirm,
}: DeliveryProps) {
  const confirm = () => {
    const detail = { quantity: 2, privateNote: 'fixture only' };
    onConfirm?.(detail);
  };
  const { tokens } = useKimenTheme();
  const target = tokens['ki-control-size-touch'];
  const confirmLabel = 'Confirm delivery';
  return (
    <View testID="delivery-native-view" style={{ backgroundColor: tokens['ki-badge-neutral-bg'] }}>
      <Text accessibilityRole="header">{title}</Text>
      {marker && <Text>{marker}</Text>}
      <View>{children}</View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={confirmLabel}
        accessibilityHint={href}
        style={{ minHeight: target, minWidth: target }}
        onPress={confirm}
      >
        {Children.count(label) ? label : <Text allowFontScaling>{confirmLabel}</Text>}
      </Pressable>
    </View>
  );
}

export function PickupCard() {
  return <View testID="pickup-native-view" />;
}

export const registration = {
  component: DeliveryCard,
  themeGroups: ['ki-badge'],
  consumer: {
    catalogEntry,
    props: { heading: 'title', destination: 'href', icon: 'delivery-icon' },
    slots: { '': 'children', label: 'label' },
    events: { 'delivery-confirm': 'onConfirm' },
  },
} as const;

export const options = { catalog, registry: { [tag]: registration }, closedTree: true } as const;

export function DeliverySurface({ spec }: { readonly spec: unknown }) {
  return (
    <KimenThemeProvider theme={selectNativeTheme} groups={[badge]}>
      <KiGenUiView spec={spec} options={options} />
    </KimenThemeProvider>
  );
}
