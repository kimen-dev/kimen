export type DialogPhase = 'closed' | 'opening' | 'open' | 'closing';

/** Only a settled presentation can begin a visibility transition. */
export function nextDialogTransition(
  actual: DialogPhase,
  desiredOpen: boolean,
): 'opening' | 'closing' | undefined {
  if (actual === 'closed' && desiredOpen) return 'opening';
  if (actual === 'open' && !desiredOpen) return 'closing';
}
