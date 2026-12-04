export function afterCanceledClick(event: MouseEvent, notify: () => void): void {
  event.preventDefault();
  queueMicrotask(() => {
    // A trusted click can run microtasks between listeners. Native inputs
    // roll back their preactivation state only after dispatch ends.
    if (event.eventPhase === event.NONE) notify();
    else setTimeout(notify, 0);
  });
}
