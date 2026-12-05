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
    '002-ki-button S38': ['default'],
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
  'ki-icon': { '069-ki-icon S2': ['default'] },
  'ki-spinner': { '071-ki-spinner S4': ['default'] },
  'ki-checkbox': { '006-ki-checkbox S5': ['default'], '006-ki-checkbox S6': ['default'] },
};

export function declareDeviceStates(examples) {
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
}
