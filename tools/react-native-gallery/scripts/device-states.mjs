const loading = {
  '046-button-loading S7': ['loading'],
  '046-button-loading S8': ['loading'],
  '046-button-loading S11': ['loading'],
};

export const deviceStates = {
  'ki-button': {
    '002-ki-button S3': ['default'],
    '002-ki-button S4': ['default'],
    '002-ki-button S22': ['route-path', 'route-fragment'],
    '002-ki-button S38': ['compact-xs'],
    ...loading,
  },
  'ki-icon-button': {
    '022-ki-icon-button S4': ['default'],
    '022-ki-icon-button S5': ['default'],
    '022-ki-icon-button S14': ['disabled'],
    ...loading,
  },
  'ki-drawer': {
    '103-ki-drawer S5': ['bottom'],
    '103-ki-drawer S6': ['bottom'],
    '103-ki-drawer S7': ['bottom'],
    '103-ki-drawer S16': ['scrim'],
    '103-ki-drawer S19': ['non-modal'],
  },
  'ki-icon': { '069-ki-icon S2': ['default'], '069-ki-icon S12': ['default'] },
  'ki-spinner': { '071-ki-spinner S4': ['default'] },
  'ki-checkbox': { '006-ki-checkbox S5': ['default'], '006-ki-checkbox S6': ['default'] },
};

export function declareDeviceStates(examples) {
  const statusLabels = {
    neutral: 'Offline',
    info: 'Connecting',
    success: 'Online',
    warning: 'Degraded',
    danger: 'Unavailable',
  };
  examples['ki-status'] = examples['ki-status'].map((node, index) => {
    const title = statusLabels[node.props.tone ?? 'neutral'];
    return {
      ...node,
      props: { ...node.props, ...(node.props.label ? { label: title } : {}) },
      state: { id: `state-${index + 1}`, title },
    };
  });
  const [skeleton] = examples['ki-skeleton'];
  const animatedSkeleton = { ...skeleton.props };
  delete animatedSkeleton.animated;
  examples['ki-skeleton'].push({
    ...skeleton,
    props: animatedSkeleton,
    state: { id: 'animated', title: 'Loading with animation' },
  });
  examples['ki-toast'] = examples['ki-toast'].map((node) =>
    node.props.dismissible === false
      ? { ...node, props: { ...node.props, duration: 10000 } }
      : node,
  );

  for (const tag of ['ki-button', 'ki-icon-button', 'ki-icon', 'ki-spinner', 'ki-checkbox']) {
    const [first] = examples[tag];
    examples[tag][0] = { ...first, state: { id: 'default', title: 'Default example' } };
  }
  for (const tag of ['ki-button', 'ki-icon-button']) {
    examples[tag].push({
      ...examples[tag][0],
      state: { id: 'loading', title: 'Loading', demo: 'loading' },
    });
  }
  const iconExamples = examples['ki-icon-button'];
  const disabled = iconExamples.findIndex(({ props }) => props.disabled === true);
  if (disabled >= 0)
    iconExamples[disabled] = {
      ...iconExamples[disabled],
      state: { id: 'disabled', title: 'Disabled' },
    };

  const notes = examples['ki-textarea'].find(
    ({ props }) => props.label === 'Notes' && props.rows === 3 && typeof props.value === 'string',
  );
  if (notes) {
    notes.props = {
      ...notes.props,
      value:
        'Leave the parcel at reception.\nCall the building manager if the entrance is locked and nobody answers the bell.',
    };
  }

  const [country] = examples['ki-select'];
  examples['ki-select'].push({
    ...country,
    children: country.children.map((option) =>
      option.tag === 'ki-option' && option.props.value === 'fr'
        ? { ...option, props: { ...option.props, disabled: true } }
        : option,
    ),
    state: { id: 'disabled-country', title: 'Country with a disabled option' },
  });

  for (const [id, href] of [
    ['route-path', '/start'],
    ['route-fragment', '#start'],
  ]) {
    examples['ki-button'].push({
      tag: 'ki-button',
      props: { href },
      slots: {},
      children: [href],
      state: { id, title: href, demo: 'routing' },
    });
  }

  const drawers = examples['ki-drawer'];
  const bottom = drawers.findIndex(({ props }) => props.placement === 'bottom');
  if (bottom >= 0) {
    drawers[bottom] = { ...drawers[bottom], state: { id: 'bottom', title: 'Bottom drawer' } };
    drawers.push({
      ...drawers[bottom],
      props: { ...drawers[bottom].props, closeOnBackdrop: true },
      state: { id: 'scrim', title: 'Drawer with scrim dismissal' },
    });
  }
  const nonModal = drawers.findIndex(({ props }) => props.modal === false && props.open === true);
  if (nonModal >= 0)
    drawers[nonModal] = {
      ...drawers[nonModal],
      state: { id: 'non-modal', title: 'Non-modal drawer' },
    };

  // Bind named rows to the authored example that provides the relevant interaction.
  name('ki-button', ({ props }) => props.size === 'xs', 'compact-xs', 'Extra-small button');
  name(
    'ki-code-block',
    ({ props }) => props.filename === 'main.ts',
    'code-caption',
    'Caption and code traversal',
  );
  name(
    'ki-dialog',
    ({ props }) => props.heading === 'Confirm changes',
    'modal-actions',
    'Modal entry, traversal and return',
  );
  name('ki-input', ({ props }) => props.readonly === true, 'readonly-field', 'Readonly field');
  name(
    'ki-textarea',
    ({ props }) => props.readonly === true,
    'readonly-field',
    'Readonly textarea',
  );
  name(
    'ki-filter-bar',
    ({ props }) => props.label === 'Failed runs',
    'applied-filters',
    'Applied filter removal',
  );
  name('ki-message', ({ props }) => props.branchIndex === 2, 'reply-branches', 'Branch navigation');

  name(
    'ki-alert',
    ({ props }) => props.dismissible === true,
    'alert-actions',
    'Alert actions and dismissal',
    'alert-actions',
  );
  name(
    'ki-alert',
    ({ props }) => props.tone === 'info',
    'passive-alert',
    'Alert before Save',
    'passive-alert',
  );
  name(
    'ki-chip',
    ({ props }) => props.value === 'design' && props.selected === true,
    'design-filter',
    'Design filter',
  );
  for (const tag of ['ki-mobile-nav', 'ki-mobile-nav-item']) {
    const [first] = examples[tag];
    name(tag, (node) => node === first, 'nav-routing', 'Navigate using the tab targets', 'routing');
  }

  function remember(tag, predicate) {
    const index = examples[tag].findIndex(predicate);
    if (index < 0)
      throw new Error(`${tag}: cannot find the authored example for device verification`);
    return index;
  }
  function name(tag, predicate, id, title, demo) {
    const index = remember(tag, predicate);
    examples[tag][index] = {
      ...examples[tag][index],
      state: { id, title, ...(demo ? { demo } : {}) },
    };
  }
  function add(tag, source, id, title, overrides, demo) {
    if (!source) throw new Error(`${tag}: missing the authored source for ${id}`);
    examples[tag].push({
      ...source,
      ...overrides,
      state: { id, title, ...(demo ? { demo } : {}) },
    });
  }
  name(
    'ki-card',
    ({ slots }) => slots.header?.some((child) => child.props?.href === '/projects'),
    'card-link',
    'Linked Projects header',
  );
  name(
    'ki-pagination',
    ({ props }) => props.page === 5,
    'keyboard-page-change',
    'Numbered pages and results',
    'page-results',
  );
  name(
    'ki-notification-center',
    ({ props }) => props.open === true,
    'interactive-notifications',
    'Notification entry and return',
  );

  const sourceDrawer = drawers.find(({ state }) => state?.id === 'scrim');
  if (sourceDrawer)
    add(
      'ki-drawer',
      sourceDrawer,
      'guarded-scrim',
      'Drawer with guarded scrim dismissal',
      {},
      'guarded-drawer',
    );

  const [fab] = examples['ki-fab'];
  add('ki-fab', fab, 'fab-after-page-controls', 'FAB after page controls', {}, 'traversal');
  const saveActions = examples['ki-button-group'].find(
    ({ props }) => props.label === 'Save actions',
  );
  const [save, tooltip] = saveActions.children;
  add(
    'ki-button-group',
    saveActions,
    'joined-save-menu',
    'Open the joined Save menu with TalkBack',
    {
      children: [
        save,
        {
          tag: 'ki-menu',
          props: {},
          children: [
            { tag: 'ki-menu-item', props: { value: 'copy' }, children: ['Save a copy'], slots: {} },
          ],
          slots: { anchor: tooltip.children },
        },
      ],
    },
  );
  const [progress] = examples['ki-progress'];
  add('ki-progress', progress, 'indeterminate', 'Passive indeterminate progress', {
    props: { ...progress.props, label: 'Loading', indeterminate: true },
  });
  const formatting = examples['ki-button-group'].find(({ props }) => props.toolbar);
  const history = examples['ki-button-group'].find(({ props }) => props.label === 'History');
  add(
    'ki-button-group',
    formatting,
    'formatting-traversal',
    'Formatting toolbar between controls',
    {},
    'traversal',
  );
  add(
    'ki-button-group',
    history,
    'toolbar-and-inline',
    'Switch between toolbar and ordinary controls',
    {},
    'toggle-toolbar',
  );

  const recipients = examples['ki-chip-group'].find(({ props }) => props.label === 'Recipients');
  add(
    'ki-chip-group',
    recipients,
    'chip-removal-focus',
    'Remove recipients and return to the field',
    {},
    'chip-removal',
  );
  const [fabMenu] = examples['ki-fab-menu'];
  add('ki-fab-menu', fabMenu, 'insufficient-actions', 'Menu with one action', {}, 'fab-threshold');
  add(
    'ki-fab-menu',
    fabMenu,
    'pending-open',
    'Open a menu before all actions are present',
    {
      props: { ...fabMenu.props, open: true },
    },
    'fab-threshold',
  );
  for (const [tag, source, title] of [
    ['ki-fab-menu', fabMenu, 'Open the mounted action menu'],
    ['ki-notification-center', examples['ki-notification-center'][0], 'Open mounted notifications'],
    ['ki-user-menu', examples['ki-user-menu'][1], 'Open the mounted account menu'],
  ]) {
    add(
      tag,
      source,
      'mounted-open',
      title,
      {
        props: { ...source.props, open: false },
      },
      'programmatic-open',
    );
  }

  const search = examples['ki-search'].find(({ props }) => props.open === true);
  name(
    'ki-prompt-input',
    ({ props }) => props.label === 'Draft with a file mention',
    'dismiss-mentions',
    'Dismiss file suggestions',
  );
  name(
    'ki-prompt-input',
    ({ props }) => props.busyLayout === 'bar',
    'busy-bar',
    'Waiting bar while the assistant answers',
  );
  add('ki-search', search, 'empty-fullscreen-search', 'Empty fullscreen search', {
    props: { ...search.props, value: '', mode: 'fullscreen', open: false },
    children: [],
    slots: {},
  });
  add('ki-search', search, 'recent-searches', 'Remove a recent search', {
    props: { ...search.props, value: '', open: true },
    children: search.children.filter((child) => typeof child !== 'string' && child.props.recent),
    slots: {},
  });

  const addressIndex = remember('ki-form', ({ props }) => props.heading === 'Shipping address');
  const address = examples['ki-form'][addressIndex];
  const [city] = address.children;
  const citySchema = {
    type: 'object',
    required: city.props.required ? [city.fieldName] : [],
    properties: {
      [city.fieldName]: {
        type: 'string',
        title: city.props.label,
        default: city.props.value,
      },
    },
  };
  examples['ki-form'][addressIndex] = {
    ...address,
    props: { ...address.props, schema: citySchema },
    children: [],
    expectedText: [city.props.label],
    state: { id: 'shipping-address', title: address.props.heading, demo: 'shipping-form' },
  };
  add('ki-form', address, 'invalid-address', 'Submit with two required fields empty', {
    props: {
      ...address.props,
      schema: {
        ...citySchema,
        required: [...citySchema.required, 'postalCode'],
        properties: {
          ...citySchema.properties,
          postalCode: { type: 'string', title: 'Postal code' },
        },
      },
      requiredFieldLabel: 'Enter a value',
    },
    children: [],
  });
  const fileUpload = examples['ki-file-card'].find(({ props }) => props.state === 'uploading');
  const uploadProps = { ...fileUpload.props };
  delete uploadProps.progress;
  add('ki-file-card', fileUpload, 'indeterminate-upload', 'Upload with unknown progress', {
    props: uploadProps,
  });
  const conversation = examples['ki-conversation'].find(({ props }) => props.stickToBottom);
  add(
    'ki-conversation',
    conversation,
    'conversation-scrollback',
    'Scroll back and jump to the latest reply',
    {},
    'scrollback',
  );
  const list = examples['ki-list'].find(({ props }) => props.selection === 'multiple');
  add('ki-list-item', list, 'interactive-rows', 'Interactive rows in increased contrast', {});
  const wizard = examples['ki-wizard'][0];
  add('ki-wizard-step', wizard, 'wizard-navigation', 'Move focus to the next wizard step', {});
  const [workspace, ...steps] = wizard.children;
  add('ki-wizard', wizard, 'invalid-workspace', 'Continue with a required workspace name missing', {
    children: [
      {
        ...workspace,
        props: {
          ...workspace.props,
          schema: {
            type: 'object',
            properties: { workspace: { type: 'string', title: 'Workspace name' } },
            required: ['workspace'],
          },
        },
        children: [],
      },
      ...steps.map((step) => ({ ...step, children: [] })),
    ],
  });
}
