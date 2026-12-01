/** Form owners that handle Enter without asking the browser to submit. */
export const implicitSubmitHandlers = new WeakMap<
  HTMLFormElement,
  (event: KeyboardEvent) => boolean
>();
