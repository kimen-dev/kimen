import { settleFrames } from '../../../browser-tests/visual/fixtures';
import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: [
    '<ki-select label="Chapter" value="scope">',
    '<ki-option-group label="Part one">',
    '<ki-option value="intro">Introduction</ki-option>',
    '<ki-option value="scope">Scope<span slot="end">draft</span></ki-option>',
    '</ki-option-group>',
    '<ki-divider></ki-divider>',
    '<ki-option-group label="Part two">',
    '<ki-option value="method">Method<span slot="end">connected</span></ki-option>',
    '<ki-option value="results" disabled>Results</ki-option>',
    '</ki-option-group>',
    '<span slot="footer">Drafts are not billed.</span>',
    '</ki-select>',
  ].join(''),
  minHeight: 460,
  // ki-option-group paints only inside the ki-select listbox: open it so the
  // headings, rows, rule and footer are what this gallery captures.
  prepare: async (wrapper) => {
    const select = wrapper.querySelector('ki-select');
    const trigger = select?.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
    trigger?.click();
    await settleFrames(2);
  },
} satisfies VisualGallery;
