// @spec:112-input-variants
import { expect, it } from 'vitest';
import { observePlainTextPaste } from '../browser-tests/observe-paste';

it('S8 retains the trusted paste payload after the clipboard data becomes inaccessible', () => {
  const target = new EventTarget();
  const readPaste = observePlainTextPaste(target);
  let dispatching = true;
  const event = Object.defineProperties(new Event('paste'), {
    isTrusted: { value: true },
    clipboardData: { value: { getData: () => (dispatching ? 'ABCD' : '') } },
  });

  target.dispatchEvent(event);
  dispatching = false;

  expect(readPaste()).toEqual({ trusted: true, text: 'ABCD' });
});
