import type { UiSpecNode } from '../validate.js';

const attribute = 'data-ki-block-layout';

const css = `
@scope ([data-ki-block-surface]) {
[data-ki-block-layout] {
  box-sizing: border-box;
  min-inline-size: 0;
}
:is(main, section)[data-ki-block-layout]:is(
  [data-ki-block-layout="states"], [data-ki-block-layout="settings-group"],
  [data-ki-block-layout="settings-groups"], [data-ki-block-layout="pricing"]
) {
  container: kimen-block / inline-size;
  background: var(--ki-surface-base);
  color: var(--ki-text-high-em);
  font-family: var(--ki-typography-family-body);
  overflow-wrap: anywhere;
}
[data-ki-block-layout="body"] {
  display: grid;
  gap: var(--ki-space-3xl);
  padding: var(--ki-space-7xl);
}
[data-ki-block-layout] :is(h1, h2, h3, h4, p) {
  margin-block: 0;
}
[data-ki-block-layout="body"] > :is(h1, h2),
[data-ki-block-layout="pricing-header"] > :is(h1, h2),
[data-ki-block-layout="settings-content"] > :is(h2, h3) {
  font-family: var(--ki-typography-family-display);
  font-size: var(--ki-typography-size-heading-3);
  line-height: var(--ki-typography-line-height-heading-3);
  font-weight: var(--ki-typography-weight-display-normal);
}
[data-ki-block-layout="state-content"] {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: var(--ki-space-xl);
  min-block-size: var(--ki-size-surface-compact-list);
  text-align: center;
}
[data-ki-block-layout="settings-grid"] {
  display: grid;
  grid-template-columns: var(--ki-size-surface-compact-list) minmax(0, var(--ki-size-surface-lg));
  align-items: start;
  gap: var(--ki-space-7xl);
}
[data-ki-block-layout="settings-nav"],
[data-ki-block-layout="settings-content"],
[data-ki-block-layout="settings-card"] ki-card,
[data-ki-block-layout="danger-zone"] {
  display: grid;
  gap: var(--ki-space-3xl);
}
[data-ki-block-layout="settings-nav"] {
  gap: var(--ki-space-xs);
  padding: var(--ki-space-md);
}
[data-ki-block-layout="settings-nav"],
[data-ki-block-layout="danger-zone"],
[data-ki-block-layout="plan"],
[data-ki-block-layout="plan-recommended"] {
  background: var(--ki-card-bg);
  border: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  border-radius: var(--ki-card-radius);
}
[data-ki-block-layout="settings-item"] ki-button {
  inline-size: 100%;
}
[data-ki-block-layout="settings-item"] ki-button::part(button) {
  justify-content: start;
}
[data-ki-block-layout="settings-item"] ki-button[current] {
  --ki-button-quaternary-neutral-rest-bg: var(--ki-sidebar-item-current-bg, var(--ki-surface-primary-low-em));
  --ki-button-quaternary-neutral-rest-fg: var(--ki-sidebar-item-current-fg, var(--ki-text-primary-on-primary-light));
}
[data-ki-block-layout="settings-item"] ki-button[current]::part(button) {
  border-inline-start: var(--ki-size-border-thin) solid var(--ki-text-high-em);
}
[data-ki-block-layout="settings-content"] > :is(h2, h3):focus-visible {
  outline: var(--ki-focus-ring-width) solid var(--ki-focus-ring-color);
  outline-offset: var(--ki-focus-ring-offset);
  box-shadow: var(--ki-focus-primary);
}
[data-ki-block-layout="settings-card"] ki-card > :is(ki-input, ki-select, ki-switch) {
  display: block;
  margin-block-end: var(--ki-space-xl);
}
[data-ki-block-layout="settings-card"] ki-switch {
  padding-block-start: var(--ki-space-xl);
  border-block-start: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
}
[data-ki-block-layout="danger-zone"] {
  border-color: var(--ki-outline-danger-high-em);
  padding: var(--ki-space-7xl);
  justify-items: start;
}
[data-ki-block-layout="settings-back"] {
  display: none;
}
[data-ki-block-layout="pricing-header"] {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: var(--ki-space-md);
}
[data-ki-block-layout="plan-grid"] {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--ki-space-3xl);
}
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) {
  display: grid;
  grid-template-rows: auto auto auto 1fr auto;
  gap: var(--ki-space-xl);
  padding: var(--ki-space-7xl);
}
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) > :is(h2,h3) {
  grid-row: 2;
}
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) strong {
  font-family: var(--ki-typography-family-display);
  font-size: var(--ki-typography-size-heading-2);
}
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) p,
[data-ki-block-layout="danger-zone"] p {
  color: var(--ki-text-med-em);
}
[data-ki-block-layout="plan-recommended"] {
  border: var(--ki-size-border-thin) solid var(--ki-text-high-em);
}
[data-ki-block-layout="visually-hidden"] {
  position: absolute;
  inline-size: var(--ki-size-border-hairline);
  block-size: var(--ki-size-border-hairline);
  clip-path: inset(50%);
  overflow: hidden;
  white-space: nowrap;
}
@container kimen-block (inline-size < 47.5rem) {
  [data-ki-block-layout="settings-grid"],
  [data-ki-block-layout="plan-grid"] {
    grid-template-columns: minmax(0, 1fr);
  }
  [data-ki-block-layout="settings-group"] > [data-ki-block-layout="body"] > [data-ki-block-layout="settings-grid"] > [data-ki-block-layout="settings-nav"],
  [data-ki-block-layout="settings-groups"] > [data-ki-block-layout="body"] > [data-ki-block-layout="settings-grid"] > [data-ki-block-layout="settings-content"] {
    display: none;
  }
  [data-ki-block-layout="settings-back"] {
    display: block;
  }
}
}
`;

const sheets = new WeakMap<Document, CSSStyleSheet>();

/** One static, CSP-compatible sheet per realm. No spec text enters CSS. */
export function installBlockStyles(
  surface: Element,
  props: UiSpecNode['props'],
  mountParent = surface,
): void {
  if (props?.[attribute] === undefined) return;
  surface.setAttribute('data-ki-block-surface', '');
  const doc = surface.ownerDocument;
  const Sheet = doc.defaultView?.CSSStyleSheet;
  if (Sheet === undefined) return;
  let sheet = sheets.get(doc);
  if (sheet === undefined) {
    sheet = new Sheet();
    sheet.replaceSync(css);
    sheets.set(doc, sheet);
  }
  const root = mountParent.getRootNode();
  const scope = root.nodeType === 11 && 'host' in root ? (root as ShadowRoot) : doc;
  if (!scope.adoptedStyleSheets.includes(sheet)) {
    scope.adoptedStyleSheets = [...scope.adoptedStyleSheets, sheet];
  }
}
