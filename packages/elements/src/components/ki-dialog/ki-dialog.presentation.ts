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
