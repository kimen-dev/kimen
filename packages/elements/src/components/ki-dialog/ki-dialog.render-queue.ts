import { PresentationQueue } from './ki-dialog.presentation';

/** Give a presentation the same turn through Stencil's asynchronous render. */
export class DialogPresentationQueue {
  private readonly queue = new PresentationQueue();
  private waiting: (() => void)[] | undefined;

  run(request: () => void): void {
    this.queue.run(() => {
      if (this.waiting) this.waiting.push(request);
      else request();
    });
  }

  hold(): (complete: () => void) => void {
    const waiting: (() => void)[] = [];
    this.waiting = waiting;
    return (complete) => {
      this.queue.run(() => {
        this.waiting = undefined;
        // Put older requests ahead of anything emitted by the resumed modal.
        for (const request of waiting) this.run(request);
        complete();
      });
    };
  }
}
