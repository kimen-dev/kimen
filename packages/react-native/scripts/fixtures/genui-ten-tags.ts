import { createElement } from 'react';
import { KiGenUiView } from '@kimen/react-native/genui';
import type { GenUiRegistry, KiGenUiViewProps } from '@kimen/react-native/genui';
import { KiAlert } from '@kimen/react-native/ki-alert';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiBadge } from '@kimen/react-native/ki-badge';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiCard } from '@kimen/react-native/ki-card';
import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { KiInput } from '@kimen/react-native/ki-input';
import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSelect } from '@kimen/react-native/ki-select';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as alert } from '@kimen/react-native/theme/onmars/ki-alert';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as code } from '@kimen/react-native/theme/onmars/ki-code-block';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as divider } from '@kimen/react-native/theme/onmars/ki-divider';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as listItem } from '@kimen/react-native/theme/onmars/ki-list-item';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as note } from '@kimen/react-native/theme/onmars/ki-note';
import { tokens as option } from '@kimen/react-native/theme/onmars/ki-option';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';

const registry = {
  'ki-alert': { component: KiAlert, themeGroups: ['ki-alert', 'ki-icon'] },
  'ki-avatar': { component: KiAvatar, themeGroups: ['ki-avatar'] },
  'ki-badge': { component: KiBadge, themeGroups: ['ki-badge'] },
  'ki-button': { component: KiButton, themeGroups: ['ki-button', 'ki-spinner'] },
  'ki-card': { component: KiCard, themeGroups: ['ki-card', 'ki-link'] },
  'ki-checkbox': { component: KiCheckbox, themeGroups: ['ki-checkbox'] },
  'ki-input': { component: KiInput, themeGroups: ['ki-input'] },
  'ki-list': { component: KiList, themeGroups: ['ki-link', 'ki-list', 'ki-list-item'] },
  'ki-list-item': { component: KiListItem, themeGroups: ['ki-link', 'ki-list', 'ki-list-item'] },
  'ki-markdown': {
    component: KiMarkdown,
    themeGroups: [
      'ki-button',
      'ki-checkbox',
      'ki-code-block',
      'ki-copy-button',
      'ki-divider',
      'ki-markdown',
      'ki-note',
    ],
  },
  'ki-option': { component: KiOption, themeGroups: ['ki-option'] },
  'ki-select': { component: KiSelect, themeGroups: ['ki-option', 'ki-select'] },
} satisfies GenUiRegistry;
const groups = [
  alert,
  avatar,
  badge,
  button,
  card,
  checkbox,
  code,
  copy,
  divider,
  icon,
  input,
  link,
  list,
  listItem,
  markdown,
  note,
  option,
  select,
  spinner,
];

/** Measures ten common views and the child registrations needed by list and select. */
export function GenUiApp(props: Pick<KiGenUiViewProps, 'spec' | 'onAction' | 'onDiagnostic'>) {
  return createElement(
    KimenThemeProvider,
    { theme: selectNativeTheme, groups },
    createElement(KiGenUiView, { ...props, options: { registry } }),
  );
}
