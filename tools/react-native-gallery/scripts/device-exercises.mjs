const role = (role, name, index) => ({ role, name, index });
const label = (label) => ({ label });
const displayValue = (displayValue) => ({ displayValue });
const text = (text) => ({ text });
const id = (testId) => ({ testId });
const button = (name, index) => role('button', name, index);
const press = (target) => ({ op: 'press', target });
const visible = (target) => ({ op: 'visible', target });
const absent = (target) => ({ op: 'absent', target });
const focus = (target) => ({ op: 'focus', target });
const passive = (target) => ({ op: 'passive', target });
const type = (target, value) => ({ op: 'type', target, value });
const event = (target, value) => ({ op: 'event', target, value });
const state = (target, value) => ({ op: 'state', target, value });
const prop = (target, key, value) => ({ op: 'prop', target, key, value });
const swipe = (x, y) => ({ op: 'swipe', target: id('kimen-drawer-handle'), x, y });
const opened = (value) => visible(text(`Opened ${value}`));
const activated = (value) => visible(text(`Activated ${value}`));
const open = press(button('Open example'));
const close = press(button('Close'));
const checked = (target, expected) => state(target, { checked: expected });
const disabled = (target) => state(target, { disabled: true });
const toggles = (target, initial = false) => [
  checked(target, initial),
  focus(target),
  checked(target, initial),
  press(target),
  checked(target, !initial),
];
const disclosure = (trigger, content, dismiss = close) => [
  press(trigger),
  visible(content),
  dismiss,
  absent(content),
  visible(trigger),
];

const format = [
  focus(role('togglebutton', 'Bold')),
  press(role('togglebutton', 'Bold')),
  checked(role('togglebutton', 'Bold'), false),
  disabled(button('Underline')),
  focus(role('togglebutton', 'Italic')),
];
const notification = text('Ana mentioned you');
const share = text('Share incident');
const chooseDate = press(button('Change date, 11/12/2025 – 11/16/2025'));
const conversationMenu = press(button('Options for Release notes'));
const deleteConversation = press(role('menuitem', 'Delete'));
const fab = press(button('Create'));
const closeFab = press(button('Close menu'));
const modalContent = (heading, ...steps) => [open, visible(text(heading)), ...steps];
const loading = (name) => [
  focus(button(name)),
  press(button(name)),
  state(button(name), { busy: true }),
  press(button(name)),
  visible(text('1 activation')),
  press(button('Stop loading')),
  state(button(name), { busy: false }),
];
const dateChooser = [chooseDate, visible(text('November 2025'))];
const transcript = (animated) => [
  { op: 'scrollBack' },
  press(button('Jump to latest')),
  { op: 'scrollRequest', animated },
  { op: 'scrollEnd' },
  absent(button('Jump to latest')),
  visible(role('text', 'Release history')),
];
const wizard = [
  visible(role('header', 'Workspace')),
  press(button('Next')),
  visible(role('header', 'Review')),
];

// A recipe is selected by scenario, or shared by scenarios exercising the same
// state and transition. Each recipe contains an observable host-tree outcome.
const exercises = {
  'ki-ai-label': {
    'state-4': disclosure(
      button('AI-generated: about this content'),
      text('Written from the incident reports of the last 30 days.'),
    ),
  },
  'ki-alert': {
    'alert-actions': [
      focus(button('Review')),
      event(button('Review'), 'accessibilityTap'),
      activated('Review'),
      visible(text('1 activation')),
    ],
    'passive-alert': [
      passive(text('Info heading')),
      focus(button('Save')),
      press(button('Save')),
      state(button('Save'), { selected: true }),
    ],
  },
  'ki-badge': { 'state-1': [passive(text('neutral'))] },
  'ki-breadcrumb': {
    'state-2': disclosure(button('Show 3 more levels'), role('link', 'Projects')),
  },
  'ki-button': {
    default: [focus(button('primary')), press(button('primary')), activated('primary')],
    'route-path': [press(role('link', '/start')), opened('/start')],
    'route-fragment': [press(role('link', '#start')), opened('#start')],
    'compact-xs': [
      { op: 'compactLargeText' },
      { op: 'target', target: button('xs') },
      { op: 'buttonBounds', target: button('xs'), lineHeight: 32 },
    ],
    loading: loading('primary'),
  },
  'ki-button-group': {
    'joined-save-menu': [
      { op: 'accessibility', target: button('More save options'), value: 'kimen-expand' },
      prop(button('More save options'), 'accessibilityActions', [
        { name: 'kimen-collapse', label: 'Collapse More save options' },
      ]),
      visible(role('menuitem', 'Save a copy')),
      absent(text('Activated Save')),
      { op: 'accessibility', target: button('More save options'), value: 'kimen-collapse' },
      prop(button('More save options'), 'accessibilityActions', [
        { name: 'kimen-expand', label: 'Expand More save options' },
      ]),
      absent(role('menuitem', 'Save a copy')),
    ],
    'formatting-traversal': [
      focus(button('Control before example')),
      ...format,
      focus(button('Control after example')),
    ],
    'toolbar-and-inline': [
      visible(role('toolbar', 'History')),
      focus(button('Undo')),
      press(role('checkbox', 'Toolbar mode')),
      absent(role('toolbar', 'History')),
      focus(button('Redo')),
      visible(button('Control after example')),
    ],
  },
  'ki-calendar': {
    'state-1': [
      visible(role('columnheader', 'Monday')),
      focus(button('19 November 2026')),
      press(button('19 November 2026')),
      state(button('19 November 2026'), { selected: true }),
    ],
  },
  'ki-card': {
    'state-1': [passive(text('Monthly report')), press(button('Download')), activated('Download')],
    'card-link': [
      focus(role('link', 'Projects')),
      press(role('link', 'Projects')),
      opened('/projects'),
    ],
  },
  'ki-carousel': {
    'state-1': [press(button('Next slide')), visible(label('Slide position, 2 of 3'))],
  },
  'ki-carousel-item': {
    'state-1': [press(button('Next slide')), visible(label('Slide position, 2 of 2'))],
  },
  'ki-chart': {
    'state-1': [
      press(button('View data')),
      visible(button('Visits, value 100, Share 100%')),
      visible(button('Activated, value 40, Share 40%, Continue 40%, Drop-off 60%')),
      visible(button('Retained, value 25, Share 25%, Continue 63%, Drop-off 38%')),
    ],
    'state-9': [
      press(button('View data')),
      visible(label('Runs by weekday')),
      visible(button('Mon, Platform 1,250')),
      visible(button('Thu, Platform 2,104')),
    ],
  },
  'ki-checkbox': { default: toggles(role('checkbox', 'Unchecked')) },
  'ki-checkbox-group': {
    'state-1': toggles(role('checkbox', 'Review requests'), true),
    'state-3': [
      disabled(role('checkbox', 'Email')),
      prop(role('checkbox', 'Email'), 'focusable', false),
      checked(role('checkbox', 'Email'), true),
    ],
  },
  'ki-checkpoint': {
    'state-1': [
      focus(button('Restore')),
      press(button('Restore')),
      visible(button('Cancel')),
      press(button('Restore', 1)),
      absent(button('Cancel')),
    ],
  },
  'ki-chip': { 'design-filter': toggles(role('togglebutton', 'Design'), true) },
  'ki-chip-group': {
    'chip-removal-focus': [
      press(button('Remove Ana García')),
      absent(button('Remove Ana García')),
      visible(button('Remove Luis')),
      press(button('Remove Luis')),
      absent(button('Remove Luis')),
      focus(label('Add recipient')),
    ],
  },
  'ki-citation': {
    'state-1': disclosure(button('Source 1: Procedure'), role('link', 'Procedure')),
  },
  'ki-code-block': {
    'code-caption': [
      visible(label('main.ts, TypeScript')),
      visible(text('const size = load(3);')),
      focus(button('Copy code')),
    ],
  },
  'ki-confirmation': {
    'state-1': [
      focus(button('Keep draft')),
      focus(button('Send email')),
      press(button('Send email')),
      disabled(button('Send email')),
      disabled(button('Keep draft')),
    ],
  },
  'ki-conversation': {
    '115-ki-conversation S17': transcript(true),
    'conversation-scrollback': transcript(false),
  },
  'ki-conversation-list': {
    '209-ki-conversation-list S9': [visible(button('Chart review, current page'))],
    'state-1': [
      conversationMenu,
      deleteConversation,
      visible(text('Delete this conversation?')),
      press(button('Cancel')),
      visible(button('Release notes')),
      conversationMenu,
      deleteConversation,
      press(button('Delete')),
      absent(button('Release notes')),
      visible(button('Chart review, current page')),
    ],
  },
  'ki-copy-button': {
    'state-1': [
      focus(button('Copy invite link')),
      press(button('Copy invite link')),
      { op: 'announcement', value: 'Copied' },
    ],
  },
  'ki-counter': { 'state-1': [passive(text('3')), visible(button('Notifications, 3 unread'))] },
  'ki-date-picker': {
    '124-ki-date-picker S7': [
      ...dateChooser,
      disabled(button('November 1, 2025')),
      prop(button('November 1, 2025'), 'focusable', false),
    ],
    '124-ki-date-picker S9': [
      ...dateChooser,
      press(button('Cancel')),
      absent(text('November 2025')),
      visible(button('Change date, 11/12/2025 – 11/16/2025')),
    ],
    '124-ki-date-picker S21': [
      ...dateChooser,
      disabled(button('Previous month')),
      disabled(button('Next month')),
    ],
  },
  'ki-dialog': {
    '012-ki-dialog S6': modalContent('Confirm changes', {
      op: 'modalEntry',
      value: 'Confirm changes',
    }),
    '012-ki-dialog S7': modalContent(
      'Confirm changes',
      focus(button('Close')),
      focus(button('Cancel')),
      focus(button('Confirm')),
      focus(button('Close')),
    ),
    '012-ki-dialog S8': modalContent('Confirm changes', {
      op: 'modalReturn',
      value: 'Open example',
    }),
    '012-ki-dialog S14': [{ op: 'dialogMotion', target: role('dialog', 'Confirm changes') }],
    '126-fullscreen-dialog S5': modalContent('Confirm changes', {
      op: 'modalEntry',
      value: 'Confirm changes',
    }),
    '126-fullscreen-dialog S8': modalContent('Confirm changes', {
      op: 'modalReturn',
      value: 'Open example',
    }),
  },
  'ki-drawer': {
    '103-ki-drawer S5': modalContent('Share incident', swipe(2, 60), absent(share)),
    '103-ki-drawer S6': modalContent('Share incident', swipe(60, 50), swipe(1, 25), visible(share)),
    '103-ki-drawer S16': modalContent('Share incident', { op: 'scrimInside' }, visible(share)),
    bottom: modalContent('Share incident', close, absent(share)),
    scrim: modalContent('Share incident', { op: 'scrimOutside' }, absent(share)),
    'guarded-scrim': modalContent('Share incident', { op: 'scrimOutside' }, visible(share)),
    'non-modal': [
      visible(text('Non-modal drawer')),
      press(button('Page action')),
      state(button('Page action'), { selected: true }),
      visible(text('Non-modal drawer')),
    ],
  },
  'ki-fab': {
    'fab-after-page-controls': [
      focus(button('Control before example')),
      focus(button('Compose')),
      press(button('Compose')),
      activated('Compose'),
    ],
  },
  'ki-fab-menu': {
    '128-ki-fab-menu S24': [
      fab,
      focus(role('menuitem', 'New message')),
      press(role('menuitem', 'New message')),
      absent(button('Close menu')),
      activated('New message'),
    ],
    'insufficient-actions': [
      disabled(button('Create')),
      press(button('Create')),
      absent(button('Close menu')),
    ],
    'mounted-open': [
      open,
      visible(button('Close menu')),
      visible(role('menuitem', 'New message')),
      closeFab,
      open,
      visible(button('Close menu')),
    ],
    'pending-open': [
      absent(button('Close menu')),
      press(button('Show example content')),
      visible(role('menuitem', 'New message')),
      focus(role('menuitem', 'New message')),
    ],
    'state-1': [
      fab,
      focus(role('menuitem', 'New message')),
      visible(role('link', 'New event')),
      closeFab,
      visible(button('Create')),
    ],
  },
  'ki-fab-menu-item': {
    'state-1': [
      focus(role('menuitem', 'New message')),
      press(role('menuitem', 'New message')),
      activated('New message'),
    ],
  },
  'ki-filter-bar': {
    'applied-filters': [
      press(button('Remove Status: Failed')),
      absent(button('Remove Status: Failed')),
      focus(role('searchbox', 'Search runs')),
    ],
  },
  'ki-form': {
    'invalid-address': [
      { op: 'pressAndRequestFocus', target: button('Send'), value: 'City Enter a value' },
      visible(button('City: Enter a value')),
      visible(button('Postal code: Enter a value')),
      {
        op: 'pressAndRequestFocus',
        target: button('Postal code: Enter a value'),
        value: 'Postal code Enter a value',
      },
    ],
  },
  'ki-format-date': { 'state-1': [passive(text('November 19, 2026'))] },
  'ki-format-number': { 'state-1': [passive(text('1,284.5'))], 'state-5': [passive(text('59K'))] },
  'ki-icon': { default: [passive(role('image', 'Search'))] },
  'ki-icon-button': {
    default: [focus(button('Add')), press(button('Add')), activated('Add')],
    disabled: [disabled(button('Add')), prop(button('Add'), 'focusable', false)],
    loading: loading('Add'),
  },
  'ki-image': {
    'state-1': [
      visible(text('Square crop')),
      passive(role('image', 'Low green hills under a pale sky')),
    ],
  },
  'ki-indicator': { 'state-1': [passive(role('image', 'Slides, 1 / 5'))] },
  'ki-input': {
    'state-1': [focus(label('Name'))],
    'readonly-field': [
      prop(displayValue('Locked value'), 'editable', false),
      prop(displayValue('Locked value'), 'value', 'Locked value'),
    ],
  },
  'ki-link': { 'state-1': [focus(role('link', 'catalog contract'))] },
  'ki-list': {
    'state-1': [passive(text('Inbox'))],
    'state-3': [
      focus(role('radio', 'Push notification')),
      press(role('radio', 'Push notification')),
      checked(role('radio', 'Push notification'), true),
    ],
    'state-4': [
      focus(role('checkbox', 'Luis Perez')),
      press(role('checkbox', 'Luis Perez')),
      checked(role('checkbox', 'Luis Perez'), true),
    ],
  },
  'ki-list-item': {
    'interactive-rows': [
      focus(role('checkbox', 'Luis Perez')),
      press(role('checkbox', 'Luis Perez')),
      checked(role('checkbox', 'Luis Perez'), true),
    ],
  },
  'ki-menu': {
    '081-ki-menu S6': [
      focus(role('menuitem', 'Rename')),
      press(role('menuitem', 'Rename')),
      absent(role('menuitem', 'Rename')),
      activated('Rename'),
    ],
    '081-ki-menu S10': [
      focus(label('Filter actions')),
      type(label('Filter actions'), 'Rename'),
      visible(role('menuitem', 'Rename')),
      absent(role('menuitem', 'Duplicate')),
    ],
    '081-ki-menu S19': [
      type(label('Filter actions'), 'Rename'),
      absent(role('menuitem', 'Duplicate')),
      press(button('Clear filter')),
      visible(role('menuitem', 'Duplicate')),
    ],
    'state-1': [
      focus(role('menuitem', 'Rename')),
      disabled(role('menuitem', 'Move to…')),
      close,
      absent(role('menuitem', 'Rename')),
      visible(button('Actions')),
    ],
  },
  'ki-message': {
    'reply-branches': [
      press(button('Next response')),
      visible(role('status', 'Response 3 of 3')),
      disabled(button('Next response')),
    ],
  },
  'ki-meter': {
    'state-1': [
      passive(role('meter', 'Storage')),
      prop(role('meter', 'Storage'), 'accessibilityValue', {
        text: '72 GB',
        min: 0,
        max: 100,
        now: 72,
      }),
    ],
  },
  'ki-mobile-nav': {
    'nav-routing': [focus(role('tab', 'Search')), press(role('tab', 'Search')), opened('#search')],
  },
  'ki-mobile-nav-item': {
    'nav-routing': [focus(role('tab', 'Search')), press(role('tab', 'Search')), opened('#search')],
  },
  'ki-note': { 'state-1': [passive(text('Only workspace owners can change billing details.'))] },
  'ki-notification-center': {
    '198-ki-notification-center S7': [
      visible(notification),
      close,
      absent(notification),
      visible(button('Notifications, 2 unread')),
    ],
    '198-ki-notification-center S13': [
      press(button('Mentions')),
      state(button('Mentions'), { selected: true }),
      absent(text('Deploy failed')),
    ],
    'interactive-notifications': [
      visible(notification),
      focus(button('Close')),
      visible(button('Mentions')),
    ],
    'mounted-open': [
      open,
      visible(notification),
      close,
      absent(notification),
      open,
      visible(notification),
      close,
      absent(notification),
    ],
  },
  'ki-pagination': {
    'keyboard-page-change': [
      focus(button('Next page')),
      press(button('Next page')),
      visible(role('header', 'Results for page 6')),
    ],
  },
  'ki-plan': {
    'state-2': [
      focus(button('Approve Migration')),
      press(button('Approve Migration')),
      activated('Approve Migration'),
    ],
  },
  'ki-popover': { 'state-1': disclosure(button('Filters'), text('Incident filters')) },
  'ki-progress': {
    indeterminate: [
      passive(role('progressbar', 'Loading')),
      prop(role('progressbar', 'Loading'), 'accessibilityValue', undefined),
    ],
  },
  'ki-prompt-input': {
    'state-1': [
      type(label('Message Kimen Assistant'), 'A useful draft'),
      event(label('Message Kimen Assistant'), 'submitEditing'),
      activated('A useful draft'),
    ],
    'state-2': [
      visible(displayValue('Summarise the incidents and flag recurring ones.')),
      prop(label('Draft with attachments'), 'scrollEnabled', false),
    ],
    'state-4': [
      prop(label('Next message'), 'placeholder', 'Prepare your next message'),
      prop(label('Next message'), 'scrollEnabled', false),
    ],
    'dismiss-mentions': [
      type(label('Draft with a file mention'), '@re'),
      visible(role('option', 'report.csv')),
      press(button('Close')),
      absent(role('option', 'report.csv')),
      prop(label('Draft with a file mention'), 'value', '@re'),
    ],
    'busy-bar': [
      visible(text('Thinking…')),
      focus(button('Stop generating')),
      press(button('Stop generating')),
    ],
  },
  'ki-qr': { 'state-1': [passive(role('image', 'Open onmars.dev on your phone'))] },
  'ki-radio-group': { 'state-1': toggles(role('radio', 'Basic')) },
  'ki-relative-time': { 'state-1': [passive(text('2 hours ago'))] },
  'ki-search': {
    '099-ki-search S9': [
      focus(role('searchbox', 'Search components')),
      type(role('searchbox', 'Search components'), 'button'),
      press(button('Clear search')),
      prop(role('searchbox', 'Search components'), 'value', ''),
      visible(button('Back')),
    ],
    'empty-fullscreen-search': [
      focus(role('searchbox', 'Search components')),
      visible(button('Back')),
      press(button('Back')),
      absent(button('Back')),
    ],
    'recent-searches': [
      press(button('Remove button tokens')),
      absent(role('option', 'button tokens')),
      focus(role('searchbox', 'Search components')),
    ],
  },
  'ki-select': {
    'disabled-country': [
      press(role('combobox', 'Country')),
      visible(role('option', 'Spain')),
      disabled(role('option', 'France')),
      prop(role('option', 'France'), 'focusable', false),
      press(role('option', 'France')),
      visible(role('option', 'France')),
      press(role('option', 'Portugal')),
      absent(role('option', 'France')),
      visible(text('Portugal')),
    ],
  },
  'ki-sparkline': {
    'state-2': [passive(role('image', 'Deploys, last week'))],
    'state-4': [passive(role('image', 'Runs, last five days'))],
  },
  'ki-spinner': { default: [passive(role('progressbar', 'Saving changes'))] },
  'ki-stat': { 'state-1': [passive(label('Active surfaces, 1,284, up 12% vs last week'))] },
  'ki-step': {
    'state-1': [
      visible(role('link', 'Account, Completed')),
      passive(label('Permissions, Current')),
    ],
  },
  'ki-stepper': {
    'state-3': [
      passive(role('progressbar', 'Release progress')),
      passive(label('Choose a theme, Current')),
    ],
  },
  'ki-switch': { 'state-1': toggles(role('switch', 'Notifications')) },
  'ki-tab-panel': {
    'state-1': [
      visible(role('header', 'Notifications')),
      press(role('tab', 'Email')),
      visible(role('header', 'Email')),
    ],
  },
  'ki-table': {
    'state-1': [
      visible(label('Services')),
      press(role('columnheader', 'Name')),
      prop(role('columnheader', 'Name'), 'accessibilityValue', { text: 'Descending' }),
    ],
  },
  'ki-textarea': {
    'state-1': [focus(label('Notes'))],
    'readonly-field': [
      prop(label('Readonly'), 'editable', false),
      prop(label('Readonly'), 'value', 'Locked value'),
    ],
  },
  'ki-time-input': {
    '108-ki-time-input S3': [
      press(button('Choose time')),
      press(role('option', '9:30 AM')),
      prop(label('Office opens'), 'value', '9:30 AM'),
    ],
    '108-ki-time-input S4': [
      press(button('Choose time')),
      close,
      absent(role('option', '9:30 AM')),
      prop(label('Office opens'), 'value', '9:17 AM'),
    ],
  },
  'ki-timeline': {
    'state-1': [
      visible(label('Deployment activity')),
      visible(text('Build started')),
      visible(text('All checks passed')),
    ],
  },
  'ki-timeline-item': {
    '114-ki-timeline S3': [visible(text('Nov 19, 2024'))],
    '114-ki-timeline S5': [
      focus(button('Details')),
      press(button('Details')),
      state(button('Details'), { expanded: true }),
    ],
  },
  'ki-toast': { 'state-1': [press(button('Dismiss')), absent(text('Changes saved'))] },
  'ki-toaster': {
    'state-1': [
      press(button('Dismiss', 0)),
      absent(text('Changes saved')),
      visible(text('Sync complete.')),
    ],
    '049-ki-toast S26': [
      press(button('Dismiss', 0)),
      absent(text('Changes saved')),
      visible(text('Sync complete.')),
      focus(button('Dismiss')),
    ],
  },
  'ki-toolbar': {
    'state-1': [
      focus(role('togglebutton', 'Bold')),
      focus(button('More actions')),
      press(button('More actions')),
      visible(role('menuitem', 'Italic')),
    ],
  },
  'ki-tooltip': {
    'state-2': [
      { op: 'longPress', target: button('Retention') },
      visible(text('Deleted projects stay restorable for 30 days.')),
      event(button('Retention'), 'pressOut'),
      absent(text('Deleted projects stay restorable for 30 days.')),
    ],
  },
  'ki-tree': { 'state-2': toggles(role('checkbox', 'Summary'), true) },
  'ki-tree-item': {
    'state-1': [
      visible(button('Guides')),
      disabled(button('Migration')),
      { op: 'accessibility', target: button('Guides'), value: 'collapse' },
      absent(button('Setup')),
    ],
  },
  'ki-user-menu': {
    'state-1': [visible(role('menuitem', 'Profile')), focus(role('menuitem', 'Profile'))],
    'state-2': disclosure(button('Account: Ana García, AG'), role('menuitem', 'Sign out')),
    'mounted-open': [open, visible(role('radio', 'Light')), focus(role('radio', 'Light'))],
  },
  'ki-wizard': {
    'state-1': wizard,
    'invalid-workspace': [
      visible(role('header', 'Workspace')),
      { op: 'pressAndRequestFocus', target: button('Next'), value: 'Workspace name Required' },
      absent(role('header', 'Review')),
    ],
  },
  'ki-wizard-step': { 'wizard-navigation': wizard },
};

const mutations = {
  visible: 'hide',
  passive: 'activatePassive',
  state: 'state',
  prop: 'prop',
  style: 'style',
  target: 'shrink',
  focus: 'disableFocus',
  buttonBounds: 'skipTextScale',
  modalEntry: 'omitModalTarget',
  modalReturn: 'omitModalTarget',
  pressAndRequestFocus: 'omitFieldTarget',
  dialogMotion: 'alwaysReduceMotion',
};

export function checklistExercise(tag, scenario, state) {
  const steps = exercises[tag]?.[scenario] ?? exercises[tag]?.[state];
  if (!steps?.length) throw new Error(`${tag}: ${scenario} has no executable outcome for ${state}`);
  const step = steps.findLastIndex(({ op }) => Object.hasOwn(mutations, op));
  const mutation =
    step >= 0
      ? { step, kind: mutations[steps[step].op] }
      : steps[0].op === 'press' && steps[1]?.op === 'absent'
        ? { step: 1, kind: 'skipDismissal' }
        : undefined;
  if (!mutation)
    throw new Error(`${tag}: ${scenario} has no observable outcome mutation for ${state}`);
  return { state, steps, mutation };
}
