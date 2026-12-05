export type DialogPhase = 'closed' | 'opening' | 'open' | 'closing';

/** Only a settled presentation can begin a visibility transition. */
export function nextDialogTransition(
  actual: DialogPhase,
  desiredOpen: boolean,
): 'opening' | 'closing' | undefined {
  if (actual === 'closed' && desiredOpen) return 'opening';
  if (actual === 'open' && !desiredOpen) return 'closing';
}

/** Serialize presentation and the requests made by its synchronous callbacks. */
export class PresentationQueue {
  private pending: (() => void)[] | undefined;

  run(request: () => void): void {
    if (this.pending) {
      this.pending.push(request);
      return;
    }
    const pending = [request];
    this.pending = pending;
    try {
      for (const task of pending) task();
    } finally {
      this.pending = undefined;
    }
  }
}
