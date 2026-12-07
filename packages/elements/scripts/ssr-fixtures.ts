import { BADGE_HTML, referenceRoute, subdivisionWeek } from './ssr-markup.mjs';

export { BADGE_HTML };

export type SsrMode = 'disabled' | 'delayed' | 'normal';

export interface FormFixture {
  name: string;
  ready: string;
  nested?: string;
  form: string;
  text: string;
  check: string;
}

export interface FormFixtureResult {
  field: { sameNode: boolean; focused: boolean; value: string; selection: (number | null)[] };
  checkbox: { sameNode: boolean; checked: boolean };
  values: [string, FormDataEntryValue][];
  inert: string | null;
  errors: string[];
  sameNested: boolean;
}

export interface BooleanFixtureResult {
  disabled: boolean[];
  dismissible: boolean[];
  dismiss: { name: string | null; focusable: boolean };
  errors: string[];
}

export const SSR_SCRIPT_PATH = '/__kimen_ssr__/register.js';
export const SSR_ARTIFACT = 'reports/ssr-probe/badge.json';
export const SENTINEL_INERT = 'Awaiting enhancement';
const SENTINEL_ENHANCED = 'Enhanced';

// macOS WebKit can omit native buttons without an explicit sequential tab stop.
export const badgeDocument = `<!doctype html>
<html lang="en" data-ki-theme="onmars" data-ki-color-scheme="light">
<head>
  <meta charset="utf-8">
  <title>SSR badge pilot</title>
  <link rel="icon" href="data:,">
  <script type="module" src="${SSR_SCRIPT_PATH}"></script>
</head>
<body>
  <main>
    <p id="script-sentinel">${SENTINEL_INERT}</p>
    <button type="button" tabindex="0">Previous control</button>
    ${BADGE_HTML}
    <button type="button" tabindex="0">Next control</button>
    <a href="#details" tabindex="-1">Read details</a>
    <h1 id="details">Details</h1>
  </main>
</body>
</html>`;

const badgeRegistration = `import { defineCustomElement } from '@kimen/elements/ki-badge';
const host = document.querySelector('ki-badge[s-id]');
globalThis.__kimenSsrBadgeNodes = { host, part: host?.shadowRoot?.querySelector('[part="badge"]') };
defineCustomElement();
document.getElementById('script-sentinel').textContent = ${JSON.stringify(SENTINEL_ENHANCED)};`;

function fixtureDocument(name: string, content: string): string {
  return `<!doctype html><html lang="en" data-ki-theme="onmars" data-ki-color-scheme="light">
<head><meta charset="utf-8"><title>SSR fixture</title><link rel="icon" href="data:,">
<script type="module" src="/__kimen_ssr__/${name}.js"></script></head>
<body><p id="script-sentinel">${SENTINEL_INERT}</p>${content}</body></html>`;
}

const nativeForm = `<form id="native-form">
  <ki-card><label>Topic <input data-ssr-text name="topic" value="Original"></label>
  <label><input data-ssr-check type="checkbox" name="updates" value="yes"> Updates</label></ki-card>
  <ki-alert tone="danger" heading="Notice">Review your entries.</ki-alert>
</form>`;

const lazyRegistration = `import { defineCustomElements } from '@kimen/elements/loader';
await defineCustomElements();
document.getElementById('script-sentinel').textContent = 'Enhanced';`;

const formReady = `
const card = document.querySelector('ki-card');
const alert = document.querySelector('ki-alert');
const icon = alert.shadowRoot.querySelector('ki-icon');
await Promise.all([card, alert, icon].map(async (node) => {
  await customElements.whenDefined(node.localName);
  await node.componentOnReady?.();
  while (node.hasAttribute('s-id')) await new Promise(requestAnimationFrame);
}));
await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
`;
const markFormReady = `
const sentinel = document.getElementById('script-sentinel');
sentinel.textContent = 'Enhanced';
sentinel.setAttribute('data-ready', '');
`;
const registerForm = `import { defineCustomElements } from '@kimen/elements/loader';
await defineCustomElements();
${formReady}`;

const fieldAppearances = ['ki-input', 'ki-textarea']
  .flatMap((tag) =>
    ['filled', 'outlined'].map(
      (appearance) => `
    <${tag} id="${tag}-${appearance}-invalid" label="Check value" appearance="${appearance}" custom-error="Correct this value"></${tag}>
    <${tag} id="${tag}-${appearance}-valid" label="Value" appearance="${appearance}"></${tag}>`,
    ),
  )
  .join('');

const stylesheetControls =
  '<ki-button href="#details">Read details</ki-button>'.repeat(20) +
  '<h1 id="details">Details</h1>';
const registerButtons = `import { defineCustomElement } from '@kimen/elements/ki-button';
defineCustomElement();
document.getElementById('script-sentinel').textContent = 'Enhanced';`;
const initialDialog =
  '<ki-dialog open heading="Confirm" confirm-label="Confirm action"><p>Review changes</p><a slot="footer" href="#help">Help</a></ki-dialog>';

const dateInvokers =
  '<ki-date-picker label="Start date"></ki-date-picker><ki-date-picker label="End date"></ki-date-picker>';
const expandedTree = `<ki-tree label="Project files">
  <ki-tree-item expanded>Project
    <ki-tree-item><a href="/overview">Overview</a></ki-tree-item>
    <ki-tree-item slot="children"><a href="/settings">Settings</a></ki-tree-item>
  </ki-tree-item>
</ki-tree>`;

const ratingForm = '<form><ki-rating name="score" label="Score" value="2"></ki-rating></form>';

export const browserFixtures = {
  'rating-dsd': {
    document: fixtureDocument('rating-dsd', ratingForm),
    registration: lazyRegistration,
  },
  'rating-scoped': {
    document: fixtureDocument('rating-scoped', ratingForm),
    registration: lazyRegistration,
    shadow: 'scoped' as const,
  },
  'early-native-controls': {
    document: fixtureDocument(
      'early-native-controls',
      `<form id="native-edits">
        <ki-checkbox name="updates" value="yes">Updates</ki-checkbox>
        <ki-switch name="notify" checked>Notify</ki-switch>
        <ki-input name="topic" label="Topic" value="Original"></ki-input>
        <ki-radio-group name="region" value="us" label="Region">
          <ki-radio value="us">United States</ki-radio><ki-radio value="eu">Europe</ki-radio>
        </ki-radio-group>
        <ki-select name="choice" label="Choice" value="one">
          <ki-option value="one">One</ki-option><ki-option value="two">Two</ki-option>
        </ki-select>
      </form>`,
    ),
    registration: lazyRegistration,
  },
  'alert-dismiss': {
    document: fixtureDocument(
      'alert-dismiss',
      `<button id="before" tabindex="0">Previous control</button>
       <ki-alert tone="danger" heading="Save failed" dismissible>Try again.</ki-alert>
       <a id="after" href="#after" tabindex="0">Read help</a>`,
    ),
    registration: lazyRegistration,
  },
  'calendar-week': {
    document: fixtureDocument('calendar-week', subdivisionWeek),
    registration: `const calendar = document.querySelector('ki-calendar');
calendar.addEventListener('ki-range-change', ({ detail }) => {
  calendar.dataset.visibleRange = detail.start + '/' + detail.end;
});
${lazyRegistration}`,
  },
  'expanded-tree-dsd': {
    document: fixtureDocument('expanded-tree-dsd', expandedTree),
    registration: lazyRegistration,
  },
  'expanded-tree-scoped': {
    document: fixtureDocument('expanded-tree-scoped', expandedTree),
    registration: lazyRegistration,
    shadow: 'scoped' as const,
  },
  'expanded-tree-mixed': {
    document: fixtureDocument('expanded-tree-mixed', expandedTree),
    registration: lazyRegistration,
    shadow: { default: 'declarative-shadow-dom' as const, scoped: ['ki-tree-item'] },
  },
  'date-invokers-scoped': {
    document: fixtureDocument('date-invokers-scoped', dateInvokers),
    registration: lazyRegistration,
    shadow: 'scoped' as const,
  },
  'date-invokers-mixed': {
    document: fixtureDocument('date-invokers-mixed', dateInvokers),
    registration: lazyRegistration,
    shadow: { default: 'declarative-shadow-dom' as const, scoped: ['ki-date-picker'] },
  },
  'scoped-select-validity': {
    document: fixtureDocument(
      'scoped-select-validity',
      '<form><input name="profile" value="Saved" required><ki-select label="Region" name="region" required value="eu"><ki-option value="eu">Europe</ki-option></ki-select></form>',
    ),
    registration: lazyRegistration,
    shadow: 'scoped' as const,
  },
  'initial-search': {
    document: fixtureDocument(
      'initial-search',
      `
      <ki-search id="docked-search" mode="docked" open>
        <ki-search-suggestion value="account">Account settings</ki-search-suggestion>
        <a slot="results" href="/account">Account results</a>
      </ki-search>
      <ki-search id="full-search" mode="fullscreen" open>
        <ki-search-suggestion value="privacy">Privacy settings</ki-search-suggestion>
        <a slot="results" href="/privacy">Privacy results</a>
      </ki-search>`,
    ),
    registration: lazyRegistration,
  },
  'initial-toaster': {
    document: fixtureDocument(
      'initial-toaster',
      '<ki-toaster max="1"><ki-toast duration="0">Earlier</ki-toast><ki-toast duration="0">Settings saved</ki-toast></ki-toaster>',
    ),
    registration: lazyRegistration,
  },
  'disabled-checkbox-group': {
    document: fixtureDocument(
      'disabled-checkbox-group',
      '<button id="before-group" tabindex="0">Before</button><ki-checkbox-group disabled label="Regions"><ki-checkbox value="eu" checked>Europe</ki-checkbox><ki-checkbox value="us">United States</ki-checkbox></ki-checkbox-group><button id="after-group" tabindex="0">After</button>',
    ),
    registration: lazyRegistration,
  },
  fieldsets: {
    document: fixtureDocument(
      'fieldsets',
      `<fieldset disabled="false">
         <legend><ki-input id="legend-input" label="Legend input" custom-error="Correct legend input"></ki-input>
           <ki-checkbox id="legend-checkbox" custom-error="Correct legend checkbox">Legend checkbox</ki-checkbox>
           <fieldset disabled><ki-input id="nested-input" label="Nested input" custom-error="Hidden nested error"></ki-input></fieldset>
         </legend>
         <legend><ki-input id="later-input" label="Later legend" custom-error="Hidden later error"></ki-input></legend>
         <ki-input id="disabled-input" label="Disabled input" custom-error="Hidden input error"></ki-input>
         <ki-checkbox id="disabled-checkbox" custom-error="Hidden checkbox error">Disabled checkbox</ki-checkbox>
       </fieldset>`,
    ),
    registration: lazyRegistration,
  },
  'anchored-overlays': {
    document: fixtureDocument(
      'anchored-overlays',
      `<button id="options">Options</button>
       <ki-menu id="open-menu" anchor="options" open><ki-menu-item value="edit">Edit entry</ki-menu-item></ki-menu>
       <button id="more">More</button>
       <ki-popover id="open-popover" for="more" open><a href="/details">Read entry</a></ki-popover>`,
    ),
    registration: lazyRegistration,
  },
  textarea: {
    document: fixtureDocument(
      'textarea',
      '<form><ki-textarea label="Notes" name="notes" value="Original notes"></ki-textarea><ki-textarea label="Whitespace" value="&#10;&#9; "></ki-textarea></form>',
    ),
    registration: lazyRegistration,
  },
  'prompt-input': {
    document: fixtureDocument(
      'prompt-input',
      '<form><ki-prompt-input label="Notes" name="notes" value="Original notes"></ki-prompt-input><ki-prompt-input label="Whitespace" value="&#10;&#9; "></ki-prompt-input></form>',
    ),
    registration: lazyRegistration,
  },
  transcript: {
    document: fixtureDocument('transcript', '<ki-transcript src="/demo.vtt"></ki-transcript>'),
    registration: lazyRegistration,
  },
  'drawer-modal': {
    document: fixtureDocument(
      'drawer-modal',
      '<button type="button">Outside</button><ki-drawer open placement="bottom" heading="Confirm"><p>Drawer content</p><a slot="footer" href="#help">Help</a></ki-drawer>',
    ),
    registration: lazyRegistration,
  },
  'drawer-nonmodal': {
    document: fixtureDocument(
      'drawer-nonmodal',
      '<button type="button">Outside</button><ki-drawer open modal="false" heading="Confirm"><p>Drawer content</p><a slot="footer" href="#help">Help</a></ki-drawer>',
    ),
    registration: lazyRegistration,
  },
  dialog: {
    document: fixtureDocument('dialog', initialDialog),
    registration: lazyRegistration,
  },
  'dialog-scoped': {
    document: fixtureDocument('dialog-scoped', initialDialog),
    registration: lazyRegistration,
    shadow: 'scoped' as const,
  },
  'dialog-mixed': {
    document: fixtureDocument('dialog-mixed', initialDialog),
    registration: lazyRegistration,
    shadow: { default: 'declarative-shadow-dom' as const, scoped: ['ki-dialog'] },
  },
  validation: {
    document: fixtureDocument(
      'validation',
      `<ki-input id="topic" label="Topic" custom-error="Correct topic"></ki-input>
      <ki-input id="valid-topic" label="Valid topic"></ki-input>
      <ki-checkbox id="updates" custom-error="Accept updates">Updates</ki-checkbox>
      <ki-checkbox id="valid-updates">Valid updates</ki-checkbox>
      <ki-checkbox-group id="regions" label="Regions" custom-error="Select an option">
        <ki-checkbox value="eu">Europe</ki-checkbox>
      </ki-checkbox-group>
      <ki-textarea id="notes" label="Notes" custom-error="Correct the notes"></ki-textarea>
      <ki-textarea id="valid-notes" label="Valid notes"></ki-textarea>
      <ki-switch id="enabled" custom-error="Check this setting">Enabled</ki-switch>
      <ki-select id="country" label="Country" value="es" custom-error="Choose another country"><ki-option value="es">Spain</ki-option></ki-select>
      <ki-select id="valid-country" label="Valid country"><ki-option value="es">Spain</ki-option></ki-select>
      <ki-radio-group id="plan" label="Plan" custom-error="Change your plan"><ki-radio value="standard">Standard</ki-radio></ki-radio-group>
      ${fieldAppearances}`,
    ),
    registration: lazyRegistration,
  },
  tables: {
    document: fixtureDocument(
      'tables',
      `<ki-table id="selectable" selectable><table><thead><tr><th>Setting</th></tr></thead>
      <tbody><tr data-key="language"><td>Language</td></tr></tbody></table></ki-table>
      <ki-table id="loading" loading><table aria-busy="false"><tbody><tr><td>Region</td></tr></tbody></table></ki-table>
      <ki-table id="cancelled" loading><table aria-busy="false"><tbody><tr><td>Account</td></tr></tbody></table></ki-table>`,
    ),
    registration: lazyRegistration,
  },
  settings: {
    document: fixtureDocument('settings', referenceRoute),
    registration: lazyRegistration,
  },
  badge: {
    document: badgeDocument,
    registration: badgeRegistration,
  },
  form: {
    document: fixtureDocument('form', nativeForm),
    registration: registerForm + markFormReady,
  },
  'form-submit': {
    document: fixtureDocument(
      'form-submit',
      `<form action="/__kimen_ssr__/form-submit" method="get">
  <ki-form heading="Preferences">
    <label>Topic <input name="topic" value="Original"></label>
    <label><input type="checkbox" name="updates" value="yes"> Updates</label>
    <button type="submit" slot="actions" data-ki-button="primary" name="intent" value="save">Save preferences</button>
  </ki-form>
</form>`,
    ),
    registration: lazyRegistration,
    extraSheets: ['ki-button', 'anchor-button'],
  },
  'form-late-overwrite': {
    document: fixtureDocument('form-late-overwrite', nativeForm),
    registration:
      registerForm +
      `
document.querySelector('[data-ssr-text]').value = 'Late overwrite';
` +
      markFormReady,
  },
  'form-direct': {
    document: fixtureDocument('form-direct', nativeForm),
    registration: `import { defineCustomElement as defineCard } from '@kimen/elements/ki-card';
import { defineCustomElement as defineAlert } from '@kimen/elements/ki-alert';
import { defineCustomElement as defineIcon } from '@kimen/elements/ki-icon';
defineIcon();
defineCard();
defineAlert();
${formReady}
${markFormReady}`,
  },
  inline: {
    document: fixtureDocument('inline', stylesheetControls),
    registration: registerButtons,
  },
  linked: {
    document: fixtureDocument('linked', stylesheetControls),
    registration: registerButtons,
  },
  booleans: {
    document: fixtureDocument(
      'booleans',
      `
<ki-input id="omitted" label="Omitted"></ki-input>
<ki-input id="empty" label="Empty" disabled></ki-input>
<ki-input id="false" label="False" disabled="false"></ki-input>
<ki-toast id="default-on" duration="0">Default</ki-toast>
<ki-toast id="override-off" duration="0" dismissible="false">Override</ki-toast>`,
    ),
    registration: lazyRegistration,
  },
};
