/** The catalog's local dialog invokers. */

export const DIALOG_TAG = 'ki-dialog';

export function isDialogInvoker(component: string): boolean {
  return component === 'ki-button' || component === 'ki-icon-button';
}

export function isDialogCommand(value: unknown): boolean {
  return value === 'show-modal' || value === 'close' || value === 'request-close';
}
