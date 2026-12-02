type Schedule = (callback: () => void, delay: number) => () => void;

const INPUT_DEBOUNCE_MS = 200;

export function scheduleSearchRequest<T>(
  schedule: (callback: () => void, delay: number) => T,
  request: () => void,
): T {
  return schedule(request, INPUT_DEBOUNCE_MS);
}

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
      pending = scheduleSearchRequest(schedule, () => {
        pending = undefined;
        request();
      });
    },
  };
}

export function dismissSearch(value: string): 'clear' | 'close' {
  return value ? 'clear' : 'close';
}
