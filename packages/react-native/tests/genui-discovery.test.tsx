// @spec:314-consumer-agent-discovery
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiGenUiView } from '@kimen/react-native/genui';
import { createNativeGenUiOffer } from '@kimen/react-native/genui-offer';
import { KiBadge } from '@kimen/react-native/ki-badge';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';

import { catalogData, createCatalog } from '../../catalog/dist/index.js';
import { definition, registration, tag } from './fixtures/genui-consumer.js';
import { renderThemed } from './support.js';

it('S6: offers only complete native registrations and shares their renderer verdict', async () => {
  const missing = 'example-missing';
  const invalid = 'example-invalid';
  const second = (name: string) => ({
    tag: name,
    description: 'Shows a status.',
    whenToUse: 'Present a status.',
    whenNotToUse: 'Keep instructions visible.',
    props: {},
    slots: {},
    events: {},
  });
  const result = createCatalog(
    {
      components: {
        [tag]: definition,
        [missing]: second(missing),
        [invalid]: second(invalid),
      },
    },
    { extend: catalogData },
  );
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  const { catalog } = result;
  const entry = catalog.components[tag];
  if (!entry) throw new Error('Missing fixture entry');
  const options = {
    catalog,
    registry: {
      [tag]: { ...registration, consumer: { ...registration.consumer, catalogEntry: entry } },
      [invalid]: registration,
      'ki-badge': { component: KiBadge, themeGroups: ['ki-badge'] as const },
    },
  };
  const offer = createNativeGenUiOffer(options, ['ki-badge']);
  expect(Object.keys(offer.catalog.components).sort()).toEqual([tag, 'ki-badge']);
  for (const [component, label] of [
    [tag, 'Native delivery'],
    ['ki-badge', 'Native badge'],
  ] as const) {
    const spec = {
      version: 1,
      root: {
        component,
        props: component === tag ? { heading: label } : {},
        slots: { '': [label] },
      },
    };
    expect(offer.validate(spec).ok).toBe(true);
    const view = await renderThemed(<KiGenUiView spec={spec} options={offer.options} />, {
      groups: [badge],
    });
    expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    await view.unmount();
  }
  for (const component of [missing, invalid, 'ki-slider']) {
    const spec = { version: 1, root: { component } };
    expect(offer.validate(spec).ok).toBe(false);
    const view = await renderThemed(<KiGenUiView spec={spec} options={offer.options} />, {
      groups: [badge],
    });
    expect(view.toJSON()).toBeNull();
    await view.unmount();
  }
  expect(Object.keys(createNativeGenUiOffer(options, []).catalog.components)).toEqual([]);
});
