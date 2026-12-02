type Schedule = (callback: () => void, delay: number) => () => void;

const INPUT_DEBOUNCE_MS = 200;

export function createSearchRequests(
  schedule: Schedule,
  request: () => void,
): { cancel: () => void; queue: () => void } {
  let pending: (() => void) | undefined;

  function cancel(): void {
    pending?.();
    pending = undefined;
  }

  return {
    cancel,
    queue() {
      cancel();
      pending = schedule(() => {
        pending = undefined;
        request();
      }, INPUT_DEBOUNCE_MS);
    },
  };
}

export function dismissSearch(value: string): 'clear' | 'close' {
  return value ? 'clear' : 'close';
}
