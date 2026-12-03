import { tokens as toolbar } from '@kimen/react-native/theme/onmars/ki-toolbar';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as account } from '@kimen/react-native/theme/onmars/ki-user-menu';
import { tokens as wizard } from '@kimen/react-native/theme/onmars/ki-wizard';
import { tokens as step } from '@kimen/react-native/theme/onmars/ki-wizard-step';
import { tokens as card } from '@kimen/react-native/theme/onmars/ki-card';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as mdToolbar } from '@kimen/react-native/theme/material3/ki-toolbar';
import { tokens as mdMenu } from '@kimen/react-native/theme/material3/ki-menu';
import { tokens as mdAvatar } from '@kimen/react-native/theme/material3/ki-avatar';
import { tokens as mdAccount } from '@kimen/react-native/theme/material3/ki-user-menu';
import { tokens as mdWizard } from '@kimen/react-native/theme/material3/ki-wizard';
import { tokens as mdStep } from '@kimen/react-native/theme/material3/ki-wizard-step';
import { tokens as mdCard } from '@kimen/react-native/theme/material3/ki-card';
import { tokens as mdForm } from '@kimen/react-native/theme/material3/ki-form';
import { tokens as mdInput } from '@kimen/react-native/theme/material3/ki-input';
import { fireEvent, screen } from '@testing-library/react-native';
import { layout, overlayTests } from './overlay-support.js';

export const toolbars = overlayTests([toolbar, mdToolbar], [menu, mdMenu]);
export const accounts = overlayTests([menu, mdMenu], [avatar, mdAvatar], [account, mdAccount]);
export const wizards = overlayTests(
  [wizard, mdWizard],
  [step, mdStep],
  [card, mdCard],
  [form, mdForm],
  [input, mdInput],
);

export async function toolbarWidths(surface: number, widths: readonly number[]): Promise<void> {
  const toolbar = screen.getByTestId('kimen-toolbar-layout');
  await fireEvent(toolbar, 'layout', layout(surface, 56));
  const controls = screen.getAllByTestId('kimen-toolbar-item', { includeHiddenElements: true });
  for (const [index, width] of widths.entries()) {
    const control = controls[index];
    if (control) await fireEvent(control, 'layout', layout(width, 44));
  }
}
