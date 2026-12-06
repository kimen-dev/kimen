// @spec:311-native-genui-consumer-entries
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { createGenUiStream, KiGenUiStreamView, KiGenUiView } from '@kimen/react-native/genui';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { createCatalog } from '../../catalog/dist/register.js';
import { definition, tag } from './fixtures/genui-consumer.js';
import { renderThemed } from './support.js';

const registered = createCatalog({
  components: {
    [tag]: {
      ...definition,
      props: {
        heading: definition.props.heading,
        'label-source': { type: 'string', format: 'idref', description: 'Label reference.' },
      },
      slots: { '': 'Label content.' },
      events: {},
      actionDetails: {},
    },
  },
});
if (!registered.ok) throw new Error(JSON.stringify(registered.issues));
const catalogEntry = registered.catalog.components[tag];
if (!catalogEntry) throw new Error('Missing accessibility catalog entry.');

interface AccessibleProps {
  readonly heading: string;
  readonly nativeID?: string | undefined;
  readonly accessibilityLabel?: string | undefined;
  readonly accessibilityLabelledBy?: string | undefined;
  readonly children?: ReactNode;
}

function AccessibleDelivery({
  heading,
  nativeID,
  accessibilityLabel,
  accessibilityLabelledBy,
  children,
}: AccessibleProps) {
  return (
    <View>
      <Text nativeID={nativeID}>{heading}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityLabelledBy={accessibilityLabelledBy}
      />
      {children}
    </View>
  );
}

const settings = {
  catalog: registered.catalog,
  registry: {
    [tag]: {
      component: AccessibleDelivery,
      themeGroups: [],
      consumer: {
        catalogEntry,
        props: {
          heading: 'heading',
          'aria-label': 'accessibilityLabel',
          'label-source': 'accessibilityLabelledBy',
        },
        slots: { '': 'children' },
        events: {},
      },
    },
  },
};
const root = {
  component: tag,
  props: { heading: 'Delivery', 'aria-label': 'Confirm delivery', 'label-source': 'label' },
  slots: {
    '': [
      {
        component: tag,
        id: 'label',
        props: { heading: 'Scheduled delivery', 'aria-label': 'Details' },
      },
    ],
  },
};

it.each(['complete', 'streamed'])(
  'S11 maps the shared label and a scoped reference (%s)',
  async (mode) => {
    const stream = createGenUiStream(settings);
    const surface =
      mode === 'complete' ? (
        <KiGenUiView options={settings} spec={{ version: 1, root }} />
      ) : (
        <KiGenUiStreamView stream={stream} />
      );
    if (mode === 'streamed') {
      expect(stream.push(root).ok).toBe(true);
      expect(stream.push(root).ok).toBe(true);
    }
    await renderThemed(surface);
    const labels = screen.getAllByText('Scheduled delivery');
    const controls = screen.getAllByRole('button', { name: 'Scheduled delivery' });
    const ids = labels.map(({ props }) => props.nativeID as unknown);
    expect(new Set(ids).size).toBe(controls.length);
    for (const [index, control] of controls.entries()) {
      expect(ids[index]).toEqual(expect.any(String));
      expect(ids[index]).not.toBe('label');
      expect(control).toHaveProp('accessibilityLabel', 'Confirm delivery');
      expect(control).toHaveProp('accessibilityLabelledBy', ids[index]);
    }
  },
);

it('S11 rejects an unresolved reference at the shared catalog boundary', () => {
  const stream = createGenUiStream(settings);
  expect(stream.push({ ...root, slots: {} })).toMatchObject({
    ok: false,
    diagnostics: [expect.objectContaining({ rule: 'invalid-reference', value: 'label' })],
  });
});
