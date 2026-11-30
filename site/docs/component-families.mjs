// The families the documentation groups components by: the Components group
// of the sidebar and the component index on the docs home both read this one
// list, so a component sits in the same family everywhere.
//
// A component documentation page belongs to at most one family, and
// scripts/tests/site-contract.test.mjs fails when an entry names a page that no
// longer exists. A page missing from this list (a new component, say: the
// generator assigns no family) still builds, under "Other"; add it here.
export const componentFamilies = [
  {
    label: 'Actions',
    components: [
      'button',
      'button-group',
      'command',
      'command-palette',
      'confirmation',
      'copy-button',
      'fab',
      'fab-menu',
      'fab-menu-item',
      'icon-button',
      'menu',
      'menu-group',
      'menu-item',
      'suggestion',
      'suggestions',
      'toolbar',
      'user-menu',
    ],
  },
  {
    label: 'Forms',
    components: [
      'checkbox',
      'checkbox-group',
      'chip',
      'chip-group',
      'code-input',
      'combobox',
      'date-picker',
      'file-upload',
      'input',
      'number-input',
      'option',
      'prompt-input',
      'radio',
      'radio-group',
      'rating',
      'search',
      'search-suggestion',
      'segment',
      'segmented-control',
      'select',
      'slider',
      'switch',
      'textarea',
      'time-input',
    ],
  },
  {
    label: 'Navigation',
    components: [
      'breadcrumb',
      'breadcrumb-item',
      'conversation-list',
      'indicator',
      'link',
      'mobile-nav',
      'mobile-nav-item',
      'pagination',
      'sidebar',
      'sidebar-group',
      'sidebar-item',
      'step',
      'stepper',
      'tab',
      'tab-panel',
      'tabs',
      'toc',
      'top-nav',
      'tour',
      'tour-step',
      'tree',
      'tree-item',
    ],
  },
  {
    label: 'Feedback',
    components: [
      'ai-label',
      'alert',
      'checkpoint',
      'context-meter',
      'empty-state',
      'note',
      'notification',
      'notification-center',
      'plan',
      'plan-step',
      'progress',
      'reasoning',
      'skeleton',
      'spinner',
      'status',
      'toast',
      'toaster',
      'tool-call',
      'tooltip',
    ],
  },
  {
    label: 'Layout',
    components: [
      'accordion',
      'card',
      'carousel',
      'carousel-item',
      'details',
      'dialog',
      'divider',
      'drawer',
      'grid',
      'page-header',
      'popover',
      'scroller',
      'show-more',
      'split-panel',
      'stack',
    ],
  },
  {
    label: 'Data',
    components: [
      'artifact',
      'audio',
      'avatar',
      'avatar-group',
      'badge',
      'chart',
      'citation',
      'code-block',
      'conversation',
      'counter',
      'data-table',
      'description',
      'description-list',
      'diff',
      'feature-icon',
      'file-card',
      'file-tree',
      'format-date',
      'format-number',
      'icon',
      'image',
      'json-viewer',
      'kbd',
      'list',
      'list-item',
      'markdown',
      'message',
      'meter',
      'qr',
      'relative-time',
      'source',
      'sources',
      'sparkline',
      'stat',
      'table',
      'terminal',
      'timeline',
      'timeline-item',
      'video',
    ],
  },
];

const OTHER_FAMILY = 'Other';

/** Group component ids (`components/<name>`) by family, in family order, each sorted by name. */
export function groupByFamily(ids) {
  const familyOf = new Map(
    componentFamilies.flatMap(({ label, components }) =>
      components.map((name) => [`components/${name}`, label]),
    ),
  );
  const groups = new Map(componentFamilies.map(({ label }) => [label, []]));
  for (const id of [...ids].sort()) {
    const label = familyOf.get(id) ?? OTHER_FAMILY;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(id);
  }
  return [...groups].filter(([, members]) => members.length > 0);
}
