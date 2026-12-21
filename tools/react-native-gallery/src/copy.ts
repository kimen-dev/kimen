import type { DeviceCheck } from './model';

export const copy = {
  index: 'Components',
  search: 'Search components',
  noMatches: 'No matching components',
  theme: 'Theme',
  scheme: 'Scheme',
  density: 'Density',
  layoutDirection: (direction: 'ltr' | 'rtl') =>
    direction === 'rtl' ? 'Layout direction is right to left' : 'Layout direction is left to right',
  fixtureDirection: (direction: 'ltr' | 'rtl') =>
    `Relaunch with KIMEN_GALLERY_DIRECTION=${direction} to view this example as authored.`,
  largeText: 'Preview 200% text',
  motion: 'Reduce motion',
  contrast: 'More contrast',
  settings: 'Appearance',
  checklist: 'Device checklist',
  examples: 'Examples',
  checkDescription:
    'Mark checks after observing the result on this device. Marks are kept for this session.',
  previous: 'Previous state',
  next: 'Next state',
  open: 'Open example',
  stopLoading: 'Stop loading',
  loadingRegion: 'Loading project',
  service: 'Service',
  progressValue: (label: string, value: number, max: number) => `${label} (${value} of ${max})`,
  earlierControl: 'Control before example',
  laterControl: 'Control after example',
  toolbarMode: 'Toolbar mode',
  recipientField: 'Add recipient',
  save: 'Save',
  submit: 'Submit',
  reset: 'Reset',
  dismissals: (count: number) => `${count} ${count === 1 ? 'dismissal' : 'dismissals'}`,
  pageResults: (page: number) => `Results for page ${page}`,
  openCheckState: (id: string, title: string) => `${id}. Open ${title}`,
  submitted: (values: object) => `Submitted ${JSON.stringify(values)}`,
  openedRoute: (href: string) => `Opened ${href}`,
  activated: (label: string) => `Activated ${label}`,
  activations: (count: number) => `${count} ${count === 1 ? 'activation' : 'activations'}`,
  showContent: 'Show example content',
  hideContent: 'Hide example content',
  drawerEmail: 'Email demo prepared for this incident.',
  drawerDemoLink: 'https://example.com/incidents/demo',
  drawerLinkCopied: 'Incident link copied.',
  drawerLinkFailed: 'Could not copy the incident link.',
  drawerPageAction: 'Page action',
  state: (index: number, total: number) => `State ${index + 1} of ${total}`,
  completion: (done: number, total: number) => `${done} of ${total} checked`,
};

export function baselineChecks(ios: boolean): readonly DeviceCheck[] {
  return [
    {
      id: 'screen-reader',
      outcome: ios
        ? 'VoiceOver. Swipe through the example in reading order. Verify the spoken name, role and state, and activate each available action.'
        : 'TalkBack. Swipe through the example in reading order. Verify the spoken name, role and state, and activate each available action.',
    },
    {
      id: 'hardware-keyboard',
      outcome: ios
        ? 'Hardware keyboard. Enable Full Keyboard Access. Check traversal, visible focus, activation and focus return where applicable. Static content should add no action stop.'
        : 'Hardware keyboard. Check Tab, Shift+Tab and D-pad traversal, visible focus, activation and focus return where applicable. Static content should add no action stop.',
    },
    {
      id: 'text-scale',
      outcome:
        '200% text. Increase text size in system settings. Check labels, content, controls and scrolling for clipping or overlap.',
    },
  ];
}
