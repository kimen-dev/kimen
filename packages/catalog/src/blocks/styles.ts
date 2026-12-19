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
[data-ki-block-layout="pricing-header"] > :is(h1,h2),
[data-ki-block-layout="settings-content"] > :is(h2,h3) {
  font-size: var(--ki-space-9xl);
  line-height: var(--ki-space-11xl);
  font-weight: var(--ki-typography-weight-display-medium);
}
[data-ki-block-layout="state-content"] {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: var(--ki-space-xl);
  min-block-size: var(--ki-size-surface-compact-list);
  text-align: center;
}
[data-ki-block-layout="state-content"] > div {
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-caption-2);
  line-height: var(--ki-typography-line-height-caption-2);
}
[data-ki-block-layout="state-content"] > div > p {
  padding-inline: var(--ki-space-sm);
  border-radius: var(--ki-radius-component-xxs);
  background: var(--ki-surface-s2);
  color: var(--ki-text-high-em);
  font-family: var(--ki-typography-family-mono);
  line-height: var(--ki-typography-line-height-para);
}
:is([data-ki-block-layout="settings-group"], [data-ki-block-layout="settings-groups"]) > [data-ki-block-layout="body"] {
  gap: 0;
  padding: 0;
}
:is([data-ki-block-layout="settings-group"], [data-ki-block-layout="settings-groups"]) > [data-ki-block-layout="body"] > :is(h1,h2) {
  padding: var(--ki-space-7xl);
}
[data-ki-block-layout="settings-grid"] {
  display: grid;
  grid-template-columns: var(--ki-size-surface-compact-list) minmax(0, 1fr);
}
[data-ki-block-layout="settings-nav"],
[data-ki-block-layout="settings-content"],
[data-ki-block-layout="danger-zone"] {
  display: grid;
  align-content: start;
  gap: var(--ki-space-3xl);
}
[data-ki-block-layout="settings-content"] {
  padding: var(--ki-space-7xl);
}
[data-ki-block-layout="settings-nav"] {
  gap: var(--ki-space-xxs);
  padding: var(--ki-space-3xl) var(--ki-space-md);
  border-inline-end: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  background: var(--ki-card-bg);
}
[data-ki-block-layout="settings-nav"] > p {
  padding-inline-start: var(--ki-space-md);
  margin-block-end: var(--ki-space-md);
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-overline);
  line-height: var(--ki-typography-line-height-overline);
  font-weight: var(--ki-typography-weight-body-medium);
  text-transform: uppercase;
  letter-spacing: var(--ki-typography-letter-spacing-spaced-out);
}
[data-ki-block-layout="danger-zone"],
[data-ki-block-layout="plan"],
[data-ki-block-layout="plan-recommended"] {
  background: var(--ki-card-bg);
  border: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  border-radius: var(--ki-card-radius);
}
[data-ki-block-layout="settings-item"] ki-button {
  inline-size: 100%;
  --ki-button-sm-height: var(--ki-space-11xl);
  --ki-button-sm-radius: var(--ki-radius-component-sm);
  --ki-button-sm-padding-inline: var(--ki-space-md);
  --ki-button-sm-gap: var(--ki-space-xl);
  --ki-button-sm-line-height: var(--ki-typography-line-height-para);
  --ki-button-border-width: var(--ki-space-zero);
  --ki-button-label-padding-inline: var(--ki-space-zero);
  --ki-button-font-weight: var(--ki-typography-weight-body-normal);
  --ki-button-quaternary-neutral-rest-fg: var(--ki-text-high-em);
  --ki-button-quaternary-neutral-rest-border: var(--ki-outline-none);
  --ki-button-quaternary-neutral-hover-border: var(--ki-outline-none);
  --ki-button-quaternary-neutral-active-border: var(--ki-outline-none);
  --ki-button-justify-content: start;
  --ki-button-text-align: start;
}
[data-ki-block-layout="settings-item"] ki-button::part(button) {
  white-space: normal;
}
[data-ki-block-layout="settings-item"] ki-button ki-icon {
  color: var(--ki-text-med-em);
}
[data-ki-block-layout="settings-item"] ki-button[current] {
  --ki-button-quaternary-neutral-rest-bg: var(--ki-surface-primary-low-em);
  --ki-button-quaternary-neutral-rest-fg: var(--ki-text-primary-on-primary-light);
}
[data-ki-block-layout="settings-content"] > :is(h2, h3):focus-visible {
  outline: var(--ki-focus-ring-width) solid var(--ki-focus-ring-color);
  outline-offset: var(--ki-focus-ring-offset);
  box-shadow: var(--ki-focus-primary);
}
[data-ki-block-layout="settings-card"] ki-card {
  --ki-card-padding-block: var(--ki-space-5xl);
  --ki-card-header-padding: var(--ki-space-5xl);
  --ki-card-body-padding: var(--ki-space-5xl);
  --ki-card-footer-padding: var(--ki-space-5xl);
  --ki-card-gap: var(--ki-space-3xl);
}
[data-ki-block-layout="settings-card"] ki-card::part(body) {
  display: grid;
  gap: var(--ki-space-3xl);
}
:is([data-ki-block-layout="settings-card"], [data-ki-block-layout="danger-zone"]) :is(h3,h4),
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) > :is(h2,h3) {
  font-family: var(--ki-typography-family-body);
  font-size: var(--ki-typography-size-title-1);
  line-height: var(--ki-space-6xl);
  font-weight: var(--ki-typography-weight-body-medium);
}
[data-ki-block-layout="settings-card"] ki-switch {
  display: block;
  padding-block-start: var(--ki-space-xl);
  border-block-start: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  --ki-switch-gap: var(--ki-space-3xl);
  --ki-switch-label-font-size: var(--ki-typography-size-body-1);
  --ki-switch-label-line-height: var(--ki-typography-line-height-para);
}
[data-ki-block-layout="settings-card"] ki-switch::part(label) {
  order: -1;
  flex: 1;
  display: grid;
}
[data-ki-block-layout="settings-card"] ki-switch strong {
  font-weight: var(--ki-typography-weight-body-medium);
}
[data-ki-block-layout="settings-card"] ki-switch p,
[data-ki-block-layout="danger-zone"] p {
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-body-1);
  line-height: var(--ki-typography-line-height-para);
}
/* The slot shows the effect beside the label. Retain the component's own
   described-by target for assistive technology. */
[data-ki-block-layout="settings-card"] ki-switch::part(help) {
  position: absolute;
  inset-inline-start: 0;
  inline-size: var(--ki-size-border-hairline);
  block-size: var(--ki-size-border-hairline);
  padding: 0;
  clip-path: inset(50%);
  overflow: hidden;
}
[data-ki-block-layout="danger-zone"] {
  border-color: var(--ki-outline-danger-med-em);
  padding: var(--ki-space-5xl);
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
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: var(--ki-space-xl);
}
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) {
  display: grid;
  align-content: start;
  gap: var(--ki-space-md);
  padding: var(--ki-space-5xl);
  font-size: var(--ki-typography-size-body-1);
  line-height: var(--ki-typography-line-height-para);
}
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) strong {
  color: var(--ki-text-high-em);
  font-family: var(--ki-typography-family-display);
  font-size: var(--ki-space-9xl);
  font-weight: var(--ki-typography-weight-display-medium);
  line-height: var(--ki-space-11xl);
}
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) p {
  color: var(--ki-text-med-em);
}
:is([data-ki-block-layout="plan"], [data-ki-block-layout="plan-recommended"]) > ki-button {
  margin-block-start: var(--ki-space-md);
}
[data-ki-block-layout="plan-recommended"] {
  border: var(--ki-size-border-thin) solid var(--ki-surface-primary-med-em);
}
[data-ki-block-layout="plan-recommended"] > div {
  color: var(--ki-text-high-em);
  font-size: var(--ki-typography-size-caption-2);
  font-weight: var(--ki-typography-weight-body-medium);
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

@container kimen-block (inline-size >= 47.5rem) {
  [data-ki-block-layout="dashboard"] ki-page-header::part(title-row) {
    align-items: end;
  }
}
:is([data-ki-block-layout="dashboard"], [data-ki-block-layout="report"]) ki-page-header {
  --ki-page-header-heading-weight: var(--ki-typography-weight-display-medium);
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
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: var(--ki-space-xl);
}
[data-ki-block-layout="dashboard"] [data-ki-block-layout="metrics"],
[data-ki-block-layout="reading"] [data-ki-block-layout="metrics"] {
  gap: var(--ki-space-xl);
}
[data-ki-block-layout="plots"] ki-chart::part(card) {
  border-width: var(--ki-card-border-width);
  border-color: var(--ki-card-border-color);
  border-radius: var(--ki-card-radius);
}
[data-ki-block-layout="plots"] ki-chart::part(heading) {
  font-size: min(var(--ki-typography-size-title-2), var(--ki-layout-spacing-4xl));
  font-weight: var(--_ki-onmars, var(--ki-typography-weight-body-semibold))
    var(--_ki-material3, var(--ki-typography-weight-body-bold));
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
[data-ki-block-layout="report"] > [data-ki-block-layout="body"] {
  max-inline-size: var(--ki-size-surface-lg);
  margin-inline: auto;
}
[data-ki-block-layout="reading"] {
  max-inline-size: var(--ki-size-surface-lg);
  font-size: var(--ki-typography-size-body-2);
  line-height: var(--ki-typography-line-height-body-2);
}
[data-ki-block-layout="reading"] > [data-ki-block-layout="bar"] {
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-caption-2);
  line-height: var(--ki-typography-line-height-caption-2);
}
[data-ki-block-layout="reading"] > :is(h2,h3) {
  font-size: var(--ki-typography-size-title-1);
  font-weight: var(--ki-typography-weight-body-semibold);
  line-height: var(--ki-typography-line-height-title-1);
  margin-block-start: var(--ki-space-md);
}
[data-ki-block-layout="reading"] > ol {
  margin-block: 0;
  padding-inline-start: var(--ki-space-5xl);
}
[data-ki-block-layout="reading"] [data-ki-block-layout="panel"] {
  border-width: var(--ki-card-border-width);
  border-color: var(--ki-card-border-color);
  gap: var(--ki-space-xs);
  padding: var(--ki-space-5xl);
}
[data-ki-block-layout="reading"] [data-ki-block-layout="metrics"] > [data-ki-block-layout="panel"] {
  padding: var(--ki-space-xl);
  border-width: var(--ki-stat-border-width, var(--ki-card-border-width));
  border-color: var(--ki-stat-border, var(--ki-card-border-color));
  border-radius: var(--ki-stat-radius, var(--ki-card-radius));
}
[data-ki-block-layout="reading"] :is(ki-stat, ki-chart)::part(card) {
  border: 0;
  padding: 0;
  background: transparent;
  backdrop-filter: none;
}
[data-ki-block-layout="reading"] ki-chart::part(heading) {
  font-weight: var(--ki-typography-weight-body-bold);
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
  font-weight: var(--_ki-onmars, var(--ki-typography-weight-body-normal))
    var(--_ki-material3, var(--ki-typography-weight-body-medium));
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
/* The artifact provides the visible identity and surface. The chart keeps its
 * title and description in the accessibility tree. */
[data-ki-block-layout="agent-workspace"] ki-artifact > ki-chart[compact] {
  --ki-chart-section-gap: var(--ki-layout-spacing-zero);
}
[data-ki-block-layout="agent-workspace"] ki-artifact > ki-chart[compact]::part(card) {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}
[data-ki-block-layout="agent-workspace"] ki-artifact > ki-chart[compact]::part(heading),
[data-ki-block-layout="agent-workspace"] ki-artifact > ki-chart[compact]::part(description) {
  position: absolute;
  inline-size: var(--ki-size-border-hairline);
  block-size: var(--ki-size-border-hairline);
  margin: 0;
  clip-path: inset(50%);
  overflow: hidden;
  white-space: nowrap;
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
[data-ki-block-layout^="list-detail-"] > [data-ki-block-layout="body"] {
  position: relative;
  padding: 0;
  gap: 0;
  background: var(--ki-card-bg);
  border: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  border-radius: var(--ki-card-radius);
}
[data-ki-block-layout^="list-detail-"] > [data-ki-block-layout="body"] > ki-filter-bar {
  --ki-filter-bar-padding-block: var(--ki-space-xl);
  --ki-filter-bar-padding-inline: var(--ki-space-3xl);
  --ki-filter-bar-gap: var(--ki-space-md);
}
[data-ki-block-layout^="list-detail-"] ki-filter-bar::part(bar) {
  border: 0;
  border-block-end: var(--ki-size-border-hairline) solid var(--ki-outline-low-em);
  border-end-start-radius: 0;
  border-end-end-radius: 0;
}
[data-ki-block-layout^="list-detail-"] nav[data-ki-block-layout="pane"] {
  gap: var(--ki-space-xxs);
  align-content: start;
}
[data-ki-block-layout="record-row"] > ki-button {
  inline-size: 100%;
  --ki-button-text-align: start;
  --ki-button-justify-content: start;
  --ki-button-sm-radius: var(--ki-list-item-interactive-radius);
}
[data-ki-block-layout="record-row"] ki-button::part(button) {
  min-block-size: calc(var(--ki-space-10xl) + var(--ki-space-5xl));
  white-space: normal;
  padding-block: var(--ki-space-sm);
}
[data-ki-block-layout="record-row"] ki-button::part(label) {
  flex: 1;
  min-inline-size: 0;
}
[data-ki-block-layout="record-row"] ki-button[current] {
  --ki-button-quaternary-neutral-rest-bg: var(--ki-surface-primary-low-em);
  --ki-button-quaternary-neutral-rest-fg: var(--ki-text-primary-on-primary-light);
}
[data-ki-block-layout="record-row"] ki-button > div > div {
  flex: 1;
  min-inline-size: 0;
}
[data-ki-block-layout="record-row"] ki-badge {
  flex: none;
}
[data-ki-block-layout="record-row"] p {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--ki-list-item-primary-font-size);
  font-weight: var(--ki-list-item-primary-font-weight);
  line-height: var(--ki-list-item-primary-line-height);
}
[data-ki-block-layout="record-row"] p + p {
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-caption-2);
  font-weight: var(--ki-typography-weight-body-normal);
  line-height: var(--ki-typography-line-height-caption-2);
}
[data-ki-block-layout="record-row"] ki-button[current] p + p {
  color: inherit;
}
[data-ki-block-layout="record-detail"] {
  align-content: start;
  padding: var(--ki-space-3xl) var(--ki-space-5xl);
}
[data-ki-block-layout="record-detail"] > [data-ki-block-layout="bar"] > p {
  margin-inline-end: auto;
  color: var(--ki-text-med-em);
  font-size: var(--ki-typography-size-caption-2);
}
[data-ki-block-layout="record-detail"] > :is(h2,h3) {
  font-family: var(--ki-typography-family-display);
  font-size: var(--ki-typography-size-title-2);
  font-weight: var(--ki-typography-weight-body-semibold);
  line-height: var(--ki-typography-line-height-title-2);
}
[data-ki-block-layout="record-detail"] ki-description-list {
  line-height: var(--ki-typography-line-height-para);
  --ki-description-list-row-compact-padding: var(--ki-space-md);
}
[data-ki-block-layout="record-detail"] ki-tab-panel > p {
  margin-block-start: var(--ki-space-xl);
  font-size: var(--ki-typography-size-body-1);
  line-height: var(--ki-typography-line-height-para);
}
@container kimen-block (inline-size >= 47.5rem) {
  [data-ki-block-layout^="list-detail-"] > [data-ki-block-layout="body"] > ki-split-panel {
    block-size: var(--ki-size-surface-xs);
  }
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
  [data-ki-block-layout="dashboard"] [data-ki-block-layout="metrics"] {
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
    grid-auto-flow: row;
  }
  [data-ki-block-layout="pricing"] > [data-ki-block-layout="body"] > [data-ki-block-layout="plan-grid"] {
    display: none;
  }
  [data-ki-block-layout="settings-nav"] {
    border-inline-end: 0;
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
