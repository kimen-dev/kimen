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
  grid-template-columns: minmax(0, 1fr) var(--ki-size-surface-compact-list);
}
[data-ki-block-layout="form-section"] {
  grid-template-columns: minmax(0, 1fr) minmax(0, var(--ki-size-surface-sm));
  padding-block: var(--ki-space-3xl);
  border-block-start: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
}
[data-ki-block-layout="panel"],
[data-ki-block-layout="pane"],
[data-ki-block-layout="record-detail"],
[data-ki-block-layout^="step-"],
[data-ki-block-layout="checklist"],
[data-ki-block-layout="fields"],
[data-ki-block-layout="welcome-content"],
[data-ki-block-layout="reading"] {
  display: grid;
  min-inline-size: 0;
  gap: var(--ki-space-xl);
}
[data-ki-block-layout="panel"],
[data-ki-block-layout^="step-"] {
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
}
[data-ki-block-layout="form-actions"] {
  position: sticky;
  inset-block-end: 0;
  padding: var(--ki-space-md);
  background: var(--ki-surface-base);
  border-block-start: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
}
[data-ki-block-layout="form-actions"] > p {
  margin-inline-end: auto;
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
  max-inline-size: var(--ki-size-layout-grid-fixed-breakpoint);
  align-content: center;
}
[data-ki-block-layout="welcome-content"] > :is(ki-page-header, p) {
  text-align: center;
}
[data-ki-block-layout="welcome-content"] > p {
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-caption-2);
  line-height: var(--ki-typography-line-height-caption-2);
}
[data-ki-block-layout="chat-welcome"] ki-app-shell {
  --ki-app-shell-bg: var(--ki-surface-base);
  --ki-app-shell-content-padding: var(--ki-space-7xl);
  min-block-size: calc(var(--ki-size-surface-sm) + var(--ki-space-3xl));
}
[data-ki-block-layout="chat-welcome"] ki-app-shell::part(frame) {
  border: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  border-radius: var(--ki-card-radius);
  box-sizing: border-box;
}
[data-ki-block-layout="chat-welcome"] ki-app-shell::part(main) {
  display: grid;
  align-content: center;
}
[data-ki-block-layout="chat-welcome"] ki-app-shell::part(navigation) {
  box-sizing: border-box;
  inline-size: var(--ki-size-surface-compact-list);
  background: var(--ki-card-bg);
  border-inline-end: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  border-start-start-radius: var(--ki-card-radius);
  border-end-start-radius: var(--ki-card-radius);
}
[data-ki-block-layout="chat-welcome"] ki-conversation-list::part(history) {
  padding: var(--ki-space-xl) var(--ki-space-md);
  border: 0;
  border-radius: 0;
  background: transparent;
  gap: var(--ki-space-xxs);
}
[data-ki-block-layout="chat-welcome"] ki-conversation-list::part(row) {
  padding-inline-end: 0;
}
[data-ki-block-layout="chat-welcome"] ki-conversation-list::part(open) {
  min-block-size: max(var(--ki-density-target-min), var(--ki-space-11xl));
  font-weight: var(--ki-typography-weight-body-medium);
}
[data-ki-block-layout="chat-welcome"] ki-conversation-list::part(title) {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
[data-ki-block-layout="agent-workspace"] > [data-ki-block-layout="body"] {
  position: relative;
  min-block-size: calc(var(--ki-size-surface-sm) + var(--ki-space-14xl));
  align-content: start;
  gap: 0;
  padding: 0;
  border: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  border-radius: var(--ki-card-radius);
}
[data-ki-block-layout="agent-workspace"] [data-ki-block-layout="pane"] {
  padding: var(--ki-space-3xl);
  align-content: start;
}
[data-ki-block-layout="agent-workspace"] [data-ki-block-layout="workspace-fixed"] {
  gap: 0;
}
[data-ki-block-layout="agent-workspace"] section[data-ki-block-layout="pane"] {
  max-block-size: calc(var(--ki-size-surface-sm) + var(--ki-space-14xl));
  grid-template-rows: minmax(0, auto) auto auto;
}
[data-ki-block-layout="agent-workspace"] ki-conversation {
  min-block-size: 0;
}
[data-ki-block-layout="agent-workspace"] ki-artifact::part(header) {
  min-block-size: var(--ki-space-15xl);
  box-sizing: border-box;
}
[data-ki-block-layout="agent-workspace"] [data-ki-block-layout="workspace-fixed"] > section {
  border-inline-end: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
}
[data-ki-block-layout="agent-workspace"] ki-artifact::part(header) {
  padding: var(--ki-space-md) var(--ki-space-xl);
}
[data-ki-block-layout="agent-workspace"] ki-artifact::part(body) {
  padding: var(--ki-space-3xl);
  background: var(--ki-card-bg);
}
[data-ki-block-layout="agent-workspace"] ki-artifact::part(frame) {
  background: var(--ki-card-bg);
  border-color: var(--ki-outline-low-em);
}
/* Keep the existing action payload and accessible button label while
 * presenting these two host actions at the icon-button size. */
[data-ki-block-layout="agent-workspace"] ki-artifact > ki-button:is([slot="before-download"], [slot="after-download"])::part(button) {
  inline-size: var(--ki-button-sm-height);
  min-inline-size: var(--ki-density-target-min);
  padding: 0;
  gap: 0;
}
[data-ki-block-layout="agent-workspace"] ki-artifact > ki-button:is([slot="before-download"], [slot="after-download"])::part(label) {
  position: absolute;
  inline-size: var(--ki-size-border-hairline);
  block-size: var(--ki-size-border-hairline);
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
[data-ki-block-layout="agent-workspace"][data-artifact-dismissed] [data-ki-block-layout="compact-only"],
[data-ki-block-layout="agent-workspace"][data-artifact-dismissed] [data-ki-block-layout="workspace-fixed"] > :nth-child(2),
[data-ki-block-layout="agent-workspace"][data-artifact-dismissed] ki-split-panel::part(end),
[data-ki-block-layout="agent-workspace"][data-artifact-dismissed] ki-split-panel::part(separator),
[data-ki-block-layout="agent-workspace"][data-artifact-dismissed] ki-split-panel::part(menu-trigger) {
  display: none;
}
[data-ki-block-layout="agent-workspace"][data-artifact-dismissed] [data-ki-block-layout="workspace-fixed"] > section,
[data-ki-block-layout="agent-workspace"][data-artifact-dismissed] ki-split-panel::part(start) {
  grid-column: 1 / -1;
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
[data-ki-block-layout^="step-"]:focus-visible,
[data-ki-block-layout="record-detail"] > :is(h2,h3):focus-visible {
  outline: var(--ki-focus-ring-width) solid var(--ki-focus-ring-color);
  outline-offset: var(--ki-focus-ring-offset);
}
[data-ki-block-layout="checklist"] {
  margin-block: 0;
  padding-inline-start: var(--ki-space-7xl);
}
[data-ki-block-layout^="step-"] {
  display: list-item;
}
[data-ki-block-layout^="step-"] > * + * {
  margin-block-start: var(--ki-space-md);
}
[data-ki-block-layout="step-current"] {
  border-color: var(--ki-outline-control);
}
[data-ki-block-layout="step-done"] strong {
  text-decoration: line-through;
}
[data-ki-block-layout="step-done"] ki-icon {
  color: var(--ki-text-success-high-em);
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
  [data-ki-block-layout="record-back"],
  [data-ki-block-layout="compact-only"] {
    display: block;
  }
  [data-ki-block-layout="agent-workspace"] [data-ki-block-layout="workspace-fixed"] > section {
    border-inline-end: 0;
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
