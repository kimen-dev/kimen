import { defineCustomElement as defineCheckbox } from '../../dist/components/ki-checkbox.js';
import { defineCustomElement as defineChip } from '../../dist/components/ki-chip.js';
import { defineCustomElement as defineInput } from '../../dist/components/ki-input.js';
import { defineCustomElement as defineOption } from '../../dist/components/ki-option.js';
import { defineCustomElement as defineRadioGroup } from '../../dist/components/ki-radio-group.js';
import { defineCustomElement as defineRadio } from '../../dist/components/ki-radio.js';
import { defineCustomElement as defineSelect } from '../../dist/components/ki-select.js';
import { defineCustomElement as defineSwitch } from '../../dist/components/ki-switch.js';
import { defineCustomElement as defineTextarea } from '../../dist/components/ki-textarea.js';
import { nativeControlCss } from '../fixtures/native-controls';
import type { VisualGallery } from './galleries';
import { runVisualSuite } from './harness';

function pair(native: string, component: string): string {
  return `<div class="comparison-row"><div>${native}</div><div>${component}</div></div>`;
}

function choice(kind: 'checkbox' | 'radio' | 'switch', label: string, state = '', size = 'md') {
  const type = kind === 'radio' ? 'radio' : 'checkbox';
  const role = kind === 'switch' ? 'role="switch"' : '';
  return `<label data-ki-choice="${kind}" data-ki-size="${size}">
    <input type="${type}" ${role} ${state}>
    <span data-ki-indicator aria-hidden="true"></span>${label}
  </label>`;
}

const gallery = {
  width: 720,
  html: [
    pair('Native HTML', 'Registered component'),
    pair(
      `<div data-ki-field><label for="gallery-email">Email</label>
        <input id="gallery-email" data-ki-input data-ki-size="sm" type="email" placeholder="you@example.com">
        <p data-ki-description>Use a work address.</p>
      </div>`,
      '<ki-input label="Email" size="sm" type="email" placeholder="you@example.com" help-text="Use a work address."></ki-input>',
    ),
    pair(
      `<div data-ki-field><label for="gallery-notes">Notes</label>
        <textarea id="gallery-notes" data-ki-textarea rows="2">Two lines</textarea>
      </div>`,
      '<ki-textarea label="Notes" rows="2" value="Two lines"></ki-textarea>',
    ),
    pair(
      `<div data-ki-field><label for="gallery-location">Location</label>
        <select id="gallery-location" data-ki-select data-ki-size="lg"><option>Office</option></select>
      </div>`,
      '<ki-select label="Location" size="lg" value="office"><ki-option value="office">Office</ki-option></ki-select>',
    ),
    pair(
      `<div data-ki-field><label for="gallery-formats">Formats</label>
        <select id="gallery-formats" data-ki-select multiple size="2">
          <option selected>Text</option><option>Audio</option>
        </select>
      </div>`,
      '<ki-select label="Formats" value="text"><ki-option value="text">Text</ki-option><ki-option value="audio">Audio</ki-option></ki-select>',
    ),
    pair(
      `<span data-ki-chip>Topic</span> <a data-ki-chip href="#gallery-location">Browse</a>
        <span data-ki-chip-filter>
          <input id="gallery-filter" type="checkbox" checked>
          <label data-ki-chip="filter" for="gallery-filter">News</label>
        </span>`,
      '<ki-chip type="input">Topic</ki-chip> <ki-chip type="assist">Browse</ki-chip> <ki-chip selected>News</ki-chip>',
    ),
    pair(
      choice('checkbox', 'Checked', 'checked') + choice('checkbox', 'Disabled', 'disabled', 'sm'),
      '<ki-checkbox checked>Checked</ki-checkbox> <ki-checkbox disabled size="sm">Disabled</ki-checkbox>',
    ),
    pair(
      `<fieldset class="comparison-radio" aria-label="View">
        ${choice('radio', 'Grid', 'name="view" value="grid" checked')}
        ${choice('radio', 'List', 'name="view" value="list"')}
      </fieldset>`,
      '<ki-radio-group value="grid" label="View" label-hidden><ki-radio value="grid">Grid</ki-radio><ki-radio value="list">List</ki-radio></ki-radio-group>',
    ),
    pair(
      [
        choice('switch', 'On', 'checked', 'sm'),
        choice('switch', 'Off'),
        choice('switch', 'Disabled', 'checked disabled'),
      ].join(' '),
      '<ki-switch checked size="sm">On</ki-switch> <ki-switch>Off</ki-switch> <ki-switch checked disabled>Disabled</ki-switch>',
    ),
  ].join(''),
  prepare: async (wrapper) => {
    const style = document.createElement('style');
    style.textContent = `${nativeControlCss}
      .comparison-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--ki-space-xl); }
      .comparison-row > div { min-inline-size: 0; }
      .comparison-radio { border: 0; margin: 0; min-inline-size: 0; padding: 0; }
      .comparison-row ki-input { display: block; }
      /* Stretch the select to the column while keeping its label gap. */
      .comparison-row ki-select { display: grid; }
    `;
    wrapper.prepend(style);
    await document.fonts.ready;
    if (wrapper.scrollWidth > window.innerWidth || wrapper.scrollHeight > window.innerHeight) {
      throw new Error(
        `Native controls gallery exceeds the capture: ${String(wrapper.scrollWidth)} × ${String(wrapper.scrollHeight)} px`,
      );
    }
  },
} satisfies VisualGallery;

export function runNativeControlGallery(scheme: 'light' | 'dark'): void {
  runVisualSuite({
    name: 'native-controls',
    define: [
      defineCheckbox,
      defineChip,
      defineInput,
      defineOption,
      defineRadio,
      defineRadioGroup,
      defineSelect,
      defineSwitch,
      defineTextarea,
    ],
    gallery,
    scheme,
  });
}
