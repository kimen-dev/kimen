import type { VisualGallery } from '../../../browser-tests/visual/galleries';
import { connectChipGroupDemos, recipientsDemo, sortByDemo } from '../../examples/chip-group';

export default {
  html: [
    '<ki-chip-group label="Team" type="filter"><ki-chip selected value="design">Design</ki-chip><ki-chip value="eng">Engineering</ki-chip><ki-chip disabled>Legal</ki-chip></ki-chip-group>',
    recipientsDemo,
    sortByDemo,
    '<ki-chip-group label="Actions" type="assist"><ki-chip>Add to calendar</ki-chip><ki-chip size="sm">Directions</ki-chip></ki-chip-group>',
  ].join(''),
  prepare(wrapper) {
    connectChipGroupDemos(wrapper);
    return Promise.resolve();
  },
} satisfies VisualGallery;
