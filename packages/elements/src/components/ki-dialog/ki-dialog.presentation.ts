export type DialogPhase = 'closed' | 'opening' | 'open' | 'closing';

/** Only a settled presentation can begin a visibility transition. */
export function nextDialogTransition(
  actual: DialogPhase,
  desiredOpen: boolean,
  dispatching = false,
): 'opening' | 'closing' | undefined {
  if (dispatching) return;
  if (actual === 'closed' && desiredOpen) return 'opening';
  if (actual === 'open' && !desiredOpen) return 'closing';
}
