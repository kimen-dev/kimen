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
  [data-ki-block-layout="settings-groups"], [data-ki-block-layout="pricing"],
  [data-ki-block-layout="dashboard"], [data-ki-block-layout="report"],
  [data-ki-block-layout="agent-workspace"], [data-ki-block-layout="chat-welcome"],
  [data-ki-block-layout="create-record"], [data-ki-block-layout="onboarding"],
  [data-ki-block-layout="list-detail-list"], [data-ki-block-layout="list-detail-record"]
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
[data-ki-block-layout="pricing"] > [data-ki-block-layout="body"] > ki-table {
  position: relative;
}
[data-ki-block-layout="visually-hidden"] {
  position: absolute;
  inline-size: var(--ki-size-border-hairline);
  block-size: var(--ki-size-border-hairline);
  clip-path: inset(50%);
  overflow: hidden;
  white-space: nowrap;
}

[data-ki-block-layout="dashboard"] ki-page-header > ki-segmented-control {
  inline-size: auto;
  min-inline-size: 0;
}
[data-ki-block-layout="metrics"],
[data-ki-block-layout="plots"],
[data-ki-block-layout="workspace-fixed"],
[data-ki-block-layout="onboarding-grid"],
[data-ki-block-layout="form-section"] {
  display: grid;
  align-items: start;
  gap: var(--ki-space-3xl);
}
[data-ki-block-layout="metrics"] {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
[data-ki-block-layout="reading"] [data-ki-block-layout="metrics"] {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
[data-ki-block-layout="plots"] {
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
}
[data-ki-block-layout="workspace-fixed"] {
  grid-template-columns: minmax(0, 45fr) minmax(0, 55fr);
}
[data-ki-block-layout="onboarding-grid"] {
  grid-template-columns: minmax(0, 1fr) calc(var(--ki-size-surface-compact-list) + var(--ki-space-3xl));
  gap: var(--ki-space-7xl);
}
[data-ki-block-layout="create-record"] ki-form {
  --ki-card-bg: var(--ki-surface-base);
  --ki-card-body-padding: var(--ki-space-zero);
  --ki-card-border-width: var(--ki-space-zero);
  --ki-card-radius: var(--ki-space-zero);
  --ki-form-gap: var(--ki-space-zero);
}
[data-ki-block-layout="form-section"] {
  grid-template-columns: minmax(0, calc(var(--ki-size-surface-compact-list) + var(--ki-space-3xl))) minmax(0, calc(var(--ki-size-surface-sm) + var(--ki-space-10xl)));
  gap: var(--ki-space-7xl);
  padding-block: var(--ki-space-7xl);
  border-block-start: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
}
[data-ki-block-layout="form-section"]:first-of-type {
  border-block-start: 0;
}
[data-ki-block-layout="form-section"] > div > :is(h2,h3) {
  font-size: var(--ki-typography-size-title-1);
  line-height: var(--ki-space-6xl);
  font-weight: var(--ki-typography-weight-body-medium);
}
[data-ki-block-layout="form-section"] > div > p {
  margin-block-start: var(--ki-space-xxs);
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-body-1);
  line-height: var(--ki-typography-line-height-para);
  font-weight: var(--ki-typography-weight-body-normal);
}
[data-ki-block-layout="panel"],
[data-ki-block-layout="pane"],
[data-ki-block-layout="record-detail"],
li[data-ki-block-layout^="step-"],
[data-ki-block-layout="checklist"],
[data-ki-block-layout="fields"],
[data-ki-block-layout="welcome-content"],
[data-ki-block-layout="reading"] {
  display: grid;
  min-inline-size: 0;
  gap: var(--ki-space-xl);
}
[data-ki-block-layout="panel"],
li[data-ki-block-layout^="step-"] {
  padding: var(--ki-space-3xl);
  background: var(--ki-card-bg);
  border: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  border-radius: var(--ki-card-radius);
}
[data-ki-block-layout="pane"],
[data-ki-block-layout="record-detail"] {
  padding: var(--ki-space-md);
}
[data-ki-block-layout="bar"],
[data-ki-block-layout="form-actions"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ki-space-md);
}
[data-ki-block-layout="form-actions"] {
  justify-content: end;
  position: sticky;
  inset-block-end: 0;
  border-block-start: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  margin-inline: calc(-1 * var(--ki-space-7xl));
  margin-block-end: calc(-1 * var(--ki-space-7xl));
  padding: var(--ki-space-xl) var(--ki-space-7xl);
  background: var(--ki-card-bg);
  font-size: var(--ki-typography-size-body-1);
  line-height: var(--ki-typography-line-height-para);
}
[data-ki-block-layout="form-actions"] > p {
  margin-inline-end: auto;
  color: var(--ki-text-med-em);
}
[data-ki-block-layout="fields"] {
  max-inline-size: calc(var(--ki-size-surface-sm) + var(--ki-space-10xl));
  gap: var(--ki-space-3xl);
}
[data-ki-block-layout="reading"],
[data-ki-block-layout="welcome-content"] {
  inline-size: 100%;
  margin-inline: auto;
  gap: var(--ki-space-3xl);
}
[data-ki-block-layout="reading"] {
  max-inline-size: var(--ki-size-surface-lg);
  font-size: var(--ki-typography-size-body-2);
  line-height: var(--ki-typography-line-height-body-2);
}
[data-ki-block-layout="welcome-content"] {
  max-inline-size: var(--ki-size-surface-md);
  padding-block: var(--ki-space-7xl);
}
[data-ki-block-layout="welcome-content"] > :is(ki-page-header, p) {
  text-align: center;
}
[data-ki-block-layout="chat-welcome"] ki-app-shell {
  --ki-app-shell-bg: var(--ki-surface-base);
}
[data-ki-block-layout="chat-welcome"] ki-app-shell::part(navigation) {
  inline-size: var(--ki-size-surface-compact-list);
}
[data-ki-block-layout="record-row"] > ki-button {
  inline-size: 100%;
}
[data-ki-block-layout="record-row"] ki-button::part(button) {
  justify-content: start;
  white-space: normal;
}
[data-ki-block-layout="record-row"] ki-button[current] {
  --ki-button-quaternary-neutral-rest-bg: var(--ki-surface-primary-low-em);
  --ki-button-quaternary-neutral-rest-fg: var(--ki-text-primary-on-primary-light);
}
[data-ki-block-layout="record-row"] p {
  padding-inline: var(--ki-space-md);
  color: var(--ki-text-med-em);
}
li[data-ki-block-layout^="step-"]:focus-visible,
[data-ki-block-layout="record-detail"] > :is(h2,h3):focus-visible {
  outline: var(--ki-focus-ring-width) solid var(--ki-focus-ring-color);
  outline-offset: var(--ki-focus-ring-offset);
}
[data-ki-block-layout="onboarding-grid"] > div > [data-ki-block-layout="bar"] {
  justify-content: space-between;
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-body-1);
}
[data-ki-block-layout="checklist"] {
  margin-block: var(--ki-space-md) 0;
  padding-inline-start: 0;
  list-style: none;
  gap: var(--ki-space-md);
}
li[data-ki-block-layout^="step-"] {
  display: grid;
  grid-template-columns: var(--ki-space-5xl) minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ki-space-xl);
  padding: var(--ki-space-xl) var(--ki-space-3xl);
  font-size: var(--ki-typography-size-body-1);
  line-height: var(--ki-typography-line-height-para);
  font-weight: var(--ki-typography-weight-body-normal);
}
li[data-ki-block-layout^="step-"] strong {
  font-weight: var(--ki-typography-weight-body-semibold);
}
li[data-ki-block-layout^="step-"] > div {
  min-inline-size: 0;
}
li[data-ki-block-layout^="step-"] [data-ki-block-layout="bar"] {
  gap: var(--ki-space-xs);
}
li[data-ki-block-layout^="step-"] p {
  color: var(--ki-text-med-em);
}
li[data-ki-block-layout^="step-"] > [data-ki-block-layout="step-number"] {
  display: grid;
  place-items: center;
  inline-size: var(--ki-space-5xl);
  block-size: var(--ki-space-5xl);
  border: var(--ki-size-border-hairline) solid var(--ki-outline-control);
  border-radius: var(--ki-radius-round);
  background: var(--ki-card-bg);
  font-size: var(--ki-typography-size-caption-1);
  font-weight: var(--ki-typography-weight-body-semibold);
}
li[data-ki-block-layout="step-current"] {
  border-color: var(--ki-outline-control);
}
li[data-ki-block-layout="step-current"] > [data-ki-block-layout="step-number"] {
  background: var(--ki-surface-primary-med-em);
  color: var(--ki-text-primary-on-primary);
  border-color: var(--ki-surface-primary-med-em);
}
li[data-ki-block-layout="step-done"] strong {
  text-decoration: line-through;
  text-decoration-color: var(--ki-outline-med-em);
  color: var(--ki-text-med-em);
  font-weight: var(--ki-typography-weight-body-medium);
}
[data-ki-block-layout="step-done"] ki-icon {
  color: var(--ki-text-success-high-em);
}
[data-ki-block-layout="onboarding-grid"] > aside {
  justify-items: start;
  padding: var(--ki-space-5xl);
  font-size: var(--ki-typography-size-body-1);
  line-height: var(--ki-typography-line-height-para);
  font-weight: var(--ki-typography-weight-body-normal);
}
[data-ki-block-layout="onboarding-grid"] > aside > :is(h2,h3) {
  font: inherit;
  font-weight: var(--ki-typography-weight-body-semibold);
}
[data-ki-block-layout="onboarding-grid"] > aside > p {
  color: var(--ki-text-med-em);
}
@container kimen-block (inline-size < 30rem) {
  li[data-ki-block-layout^="step-"] {
    grid-template-columns: var(--ki-space-5xl) minmax(0, 1fr);
  }
  li[data-ki-block-layout^="step-"] > ki-button {
    grid-column: 2;
    justify-self: start;
  }
}
[data-ki-block-layout="record-back"],
[data-ki-block-layout="compact-only"] {
  display: none;
}
@container kimen-block (inline-size >= 47.5rem) {
  [data-ki-block-layout="chat-welcome"] ki-app-shell::part(header) {
    display: none;
  }
}
@container kimen-block (inline-size < 47.5rem) {
  [data-ki-block-layout="metrics"],
  [data-ki-block-layout="reading"] [data-ki-block-layout="metrics"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  [data-ki-block-layout="plots"],
  [data-ki-block-layout="workspace-fixed"],
  [data-ki-block-layout="form-section"],
  [data-ki-block-layout="onboarding-grid"] {
    grid-template-columns: minmax(0, 1fr);
  }
  [data-ki-block-layout="form-section"] {
    gap: var(--ki-space-xl);
  }
  [data-ki-block-layout="record-back"],
  [data-ki-block-layout="compact-only"] {
    display: block;
  }
  [data-ki-block-layout="agent-workspace"] ki-dialog::part(dialog) {
    inset-block-end: 0;
    inline-size: 100%;
    max-inline-size: 100%;
    margin-block: auto 0;
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  [data-ki-block-layout="workspace-fixed"] > :nth-child(2),
  :is([data-ki-block-layout="agent-workspace"], [data-ki-block-layout^="list-detail-"]) > [data-ki-block-layout="body"] > ki-split-panel::part(separator),
  :is([data-ki-block-layout="agent-workspace"], [data-ki-block-layout^="list-detail-"]) > [data-ki-block-layout="body"] > ki-split-panel::part(menu-trigger),
  :is([data-ki-block-layout="agent-workspace"], [data-ki-block-layout="list-detail-list"]) > [data-ki-block-layout="body"] > ki-split-panel::part(end),
  [data-ki-block-layout="list-detail-record"] > [data-ki-block-layout="body"] > ki-split-panel::part(start) {
    display: none;
  }
  :is([data-ki-block-layout="agent-workspace"], [data-ki-block-layout="list-detail-list"]) > [data-ki-block-layout="body"] > ki-split-panel::part(start),
  [data-ki-block-layout="list-detail-record"] > [data-ki-block-layout="body"] > ki-split-panel::part(end) {
    display: block;
    grid-column: 1 / -1;
  }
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
