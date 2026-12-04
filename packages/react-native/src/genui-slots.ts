type SlotMode = 'view-text' | 'text-only' | 'single-element' | readonly string[];

// Some slots pass text straight to a native View. Others consume only literal
// text or construct their roster from a specific set of native child views.
const slots: Readonly<Record<string, Readonly<Record<string, SlotMode>>>> = {
  'ki-accordion': { '': 'view-text' },
  'ki-alert': { actions: 'view-text', icon: 'view-text' },
  'ki-avatar-group': { '': ['ki-avatar'] },
  'ki-breadcrumb': { '': ['ki-breadcrumb-item'] },
  'ki-button': { start: 'view-text', end: 'view-text' },
  'ki-button-group': { '': 'view-text' },
  'ki-calendar': { '': ['ki-calendar-event'] },
  'ki-carousel': { '': ['ki-carousel-item'] },
  'ki-carousel-item': { '': 'view-text' },
  'ki-checkbox-group': { '': ['ki-checkbox'] },
  'ki-chip-group': { '': ['ki-chip'] },
  'ki-code-block': { '': 'text-only' },
  'ki-combobox': { '': ['ki-option'] },
  'ki-description-list': { '': ['ki-description'] },
  'ki-dialog': { footer: 'view-text' },
  'ki-drawer': { '': 'view-text', footer: 'view-text' },
  'ki-fab-menu': { '': ['ki-fab-menu-item'] },
  'ki-feature-icon': { '': 'view-text' },
  'ki-grid': { '': 'view-text' },
  'ki-icon-button': { '': 'view-text', counter: 'view-text', selected: 'view-text' },
  'ki-input': { action: 'view-text' },
  'ki-link': { end: 'view-text' },
  'ki-list': { '': ['ki-list-item'] },
  'ki-markdown': { '': 'text-only' },
  'ki-notification-center': { '': ['ki-notification'] },
  'ki-plan': { '': ['ki-plan-step'] },
  'ki-radio-group': { '': ['ki-radio'] },
  'ki-search': { '': ['ki-search-suggestion'] },
  'ki-segmented-control': { '': ['ki-segment'] },
  'ki-select': { '': ['ki-option'] },
  'ki-sources': { '': ['ki-source'] },
  'ki-stack': { '': 'view-text' },
  'ki-stepper': { '': ['ki-step'] },
  'ki-suggestion': { '': 'text-only' },
  // The table's typed native content has no neutral child tag.
  'ki-table': { '': [] },
  'ki-tabs': { '': ['ki-tab', 'ki-tab-panel'] },
  'ki-timeline': { '': 'view-text' },
  'ki-toaster': { '': ['ki-toast'] },
  'ki-tooltip': { '': 'single-element' },
  'ki-tree': { '': ['ki-tree-item'] },
  'ki-wizard': { '': ['ki-wizard-step'] },
};

export function nativeSlotMode(tag: string, slot: string): SlotMode | undefined {
  const component = Object.hasOwn(slots, tag) ? slots[tag] : undefined;
  return component && Object.hasOwn(component, slot) ? component[slot] : undefined;
}

// These slots accept ordinary content too, but give particular views composite behavior.
const composedChildren: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  'ki-accordion': { '': ['ki-details'] },
  'ki-button-group': { '': ['ki-button', 'ki-icon-button'] },
  'ki-card': { header: ['ki-link'] },
  'ki-conversation': { '': ['ki-message'] },
  'ki-list-item': { '': ['ki-link'], end: ['ki-link'] },
  'ki-menu': { '': ['ki-menu-group', 'ki-menu-item'] },
  'ki-menu-group': { '': ['ki-menu-group', 'ki-menu-item'] },
  'ki-toast': { action: ['ki-button'] },
  'ki-tree-item': { '': ['ki-tree-item'] },
  'ki-user-menu': { '': ['ki-menu-item'] },
};

export function canonicalSlotChildren(
  tag: string,
  slot: string,
  mode: SlotMode | undefined,
): readonly string[] | undefined {
  if (typeof mode === 'object') return mode;
  const component = Object.hasOwn(composedChildren, tag) ? composedChildren[tag] : undefined;
  return component && Object.hasOwn(component, slot) ? component[slot] : undefined;
}
