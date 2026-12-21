import { fireEvent, screen } from '@testing-library/react-native';
import { layout, overlayTests } from './overlay-support.js';

export const toolbars = overlayTests('ki-toolbar', 'ki-menu');
export const accounts = overlayTests('ki-menu', 'ki-avatar', 'ki-user-menu');
export const wizards = overlayTests(
  'ki-wizard',
  'ki-wizard-step',
  'ki-stepper',
  'ki-step',
  'ki-card',
  'ki-form',
  'ki-input',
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
