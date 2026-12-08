// @spec:112-input-variants
// @spec:004-ki-textarea
// @spec:156-field-custom-error
// @spec:309-web-ssr-progressive-enhancement
import { afterEach, expect, it, vi } from 'vitest';
import { KiTextarea } from './ki-textarea';

vi.mock('@stencil/core', () => ({
  AttachInternals: () => vi.fn(),
  AttrDeserialize: () => vi.fn(),
  Build: { isBrowser: true },
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Listen: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
  Watch: () => vi.fn(),
}));

const trustedEvent = { isTrusted: true };

afterEach(() => vi.unstubAllGlobals());

function textareaFixture() {
  const field = new KiTextarea();
  const handlers = field as unknown as {
    handleInput(event: InputEvent): void;
    handleBlur(event: Pick<FocusEvent, 'isTrusted'>): void;
    handleCompositionStart(event: Pick<CompositionEvent, 'isTrusted'>): void;
    handleCompositionEnd(event: Pick<CompositionEvent, 'isTrusted'>): void;
    componentWillLoad(): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    valueChanged(): void;
    validityChanged(): void;
    customErrorChanged(): void;
  };
  const host = {
    dispatchEvent: vi.fn(),
    getAttribute: vi.fn<(name: string) => string | null>(),
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    matches: vi.fn<(selector: string) => boolean>(),
  };
  const control = {
    value: '',
    setSelectionRange: vi.fn(),
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    validity: { customError: false, valueMissing: false, tooShort: false, tooLong: false },
    validationMessage: '',
    setCustomValidity: vi.fn(),
  };
  const internals = {
    setFormValue: vi.fn(),
    setValidity: vi.fn(),
    reportValidity: vi.fn(() => false),
    validity: { valid: false },
    validationMessage: '',
    states: { add: vi.fn(), delete: vi.fn() },
  };
  Reflect.set(field, 'host', host);
  Reflect.set(field, 'textarea', control);
  Reflect.set(field, 'internals', internals);
  return { field, handlers, host, control, internals };
}

function editingEvent(inputType: string, data: string | null = null, isTrusted = true): InputEvent {
  return Object.assign(
    Object.defineProperty(new Event('input'), 'isTrusted', { value: isTrusted }),
    {
      inputType,
      data,
    },
  ) as InputEvent;
}

it('S17 adopts a matching server textarea edit before synchronizing the control', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  field.value = 'Original notes';
  control.value = 'Early edit';
  Reflect.set(control, 'defaultValue', 'Original notes');
  Reflect.set(host, 'shadowRoot', { querySelector: () => control });

  handlers.componentWillLoad();
  field.componentDidLoad();

  expect(control.value).toBe('Early edit');
  expect(internals.setFormValue).toHaveBeenLastCalledWith('Early edit');
  handlers.handleBlur(trustedEvent);
  expect(host.dispatchEvent).toHaveBeenCalledOnce();
});

it('S14 validates the submitted text when the browser has provisional text before input bubbles', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.required = true;
  field.maxlengthMode = 'hard';
  field.maxlength = 3;
  control.validity.valueMissing = true;
  field.componentDidLoad();

  control.value = 'k';
  control.validity.valueMissing = false;
  field.maxlength = 2;
  handlers.validityChanged();

  expect(internals.setFormValue).toHaveBeenLastCalledWith('');
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ valueMissing: true }),
    'Fill out this field.',
    control,
  );
  expect(control.value).toBe('k');
});

it('S1 mirrors a composing input without stopping or replacing the native event', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  control.value = 'k';
  const notification = Object.assign(editingEvent('insertCompositionText', 'k'), {
    isComposing: true,
  });
  const stop = vi.spyOn(notification, 'stopPropagation');
  handlers.handleInput(notification);

  expect(field.value).toBe('k');
  expect(internals.setFormValue).toHaveBeenLastCalledWith('k');
  expect(stop).not.toHaveBeenCalled();
  expect(host.dispatchEvent).not.toHaveBeenCalled();
});

it('S8 S9 mirrors an over-limit browser edit and its native validity', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.maxlengthMode = 'hard';
  field.maxlength = 3;
  field.minlength = 3;
  control.value = 'ABCD';
  control.validity.tooLong = true;
  handlers.handleInput(editingEvent('insertText'));

  expect(control.value).toBe('ABCD');
  expect(field.value).toBe('ABCD');
  expect(internals.setFormValue).toHaveBeenLastCalledWith('ABCD');
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: false, tooLong: true }),
    'Shorten the text to fit the character limit.',
    control,
  );
  expect(control.setSelectionRange).not.toHaveBeenCalled();
});

it.for([false, true])(
  'S13 S20 keeps the reset draft after late IME input (composition ended: %s)',
  (ended) => {
    const { field, handlers, host, control, internals } = textareaFixture();
    host.getAttribute.mockReturnValue('R');
    field.value = 'A';
    handlers.valueChanged();
    handlers.handleCompositionStart(trustedEvent);
    control.value = 'Ak';
    handlers.handleInput(
      Object.assign(editingEvent('insertCompositionText', 'k'), { isComposing: true }),
    );

    field.formResetCallback();
    expect(control.value).toBe('R');
    if (ended) handlers.handleCompositionEnd(trustedEvent);
    control.value = 'Rか';
    handlers.handleInput(
      Object.assign(editingEvent(ended ? 'insertFromComposition' : 'insertCompositionText', 'か'), {
        isComposing: !ended,
      }),
    );
    if (!ended) handlers.handleCompositionEnd(trustedEvent);
    handlers.handleBlur(trustedEvent);

    expect(control.value).toBe('R');
    expect(field.value).toBe('R');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('R');
    expect(host.dispatchEvent).not.toHaveBeenCalled();

    control.value = 'RZ';
    handlers.handleInput(editingEvent('insertText', 'Z'));
    handlers.handleBlur(trustedEvent);

    expect(field.value).toBe('RZ');
    expect(internals.setFormValue).toHaveBeenLastCalledWith('RZ');
    expect(host.dispatchEvent).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: 'change' }),
    );
  },
);

function applyBrowserPaste(
  { control, handlers }: ReturnType<typeof textareaFixture>,
  text: string,
) {
  control.value = text;
  handlers.handleInput(editingEvent('insertFromPaste'));
}

it.for([
  [true, 'A\nBC', 'A\nBC', 0, 3, 'tooLong'],
  [false, 'A\r\n', 'A\n', 3, 5, 'tooShort'],
] as const)(
  'S5 S6 validates a notified edit even with clear native length flags (trusted: %s)',
  ([trusted, editorValue, value, minimum, maximum, flag]) => {
    const { field, handlers, control, internals } = textareaFixture();
    field.maxlengthMode = 'hard';
    field.maxlength = 5;
    control.value = editorValue;
    handlers.handleInput(editingEvent('insertReplacementText', null, trusted));

    field.minlength = minimum;
    field.maxlength = maximum;
    handlers.validityChanged();

    expect(field.value).toBe(value);
    expect(internals.setFormValue).toHaveBeenLastCalledWith(value);
    expect(internals.setValidity).toHaveBeenLastCalledWith(
      expect.objectContaining({ [flag]: true }),
      expect.any(String),
      control,
    );
  },
);

it('S2 S6 preserves the custom error when a browser paste leaves the value unchanged', () => {
  const fixture = textareaFixture();
  const { field, handlers, control, internals } = fixture;
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  field.value = 'ABC';
  handlers.valueChanged();
  field.customError = 'Server rejected ABC';
  handlers.customErrorChanged();
  internals.setFormValue.mockClear();

  applyBrowserPaste(fixture, 'ABC');

  expect(control.value).toBe('ABC');
  expect(control.setCustomValidity).toHaveBeenLastCalledWith('Server rejected ABC');
  expect(internals.setFormValue).not.toHaveBeenCalled();
});

it('S20 S2 S6 synchronizes a script-notified value without withdrawing the error or committing', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  field.value = 'ABC';
  field.customError = 'Server rejected ABC';
  field.componentDidLoad();

  control.value = 'XYZ';
  handlers.handleInput(editingEvent('insertText', 'XYZ', false));
  handlers.handleBlur(trustedEvent);

  expect(field.value).toBe('XYZ');
  expect(internals.setFormValue).toHaveBeenLastCalledWith('XYZ');
  expect(control.setCustomValidity).toHaveBeenLastCalledWith('Server rejected ABC');
  expect(host.dispatchEvent).not.toHaveBeenCalled();
});

it.for([
  ['user paste', undefined, 1],
  ['host replacement', 'XYZ', 0],
  ['host write of the current text', 'ABC', 1],
] as const)('S20 blur commits against the baseline after %s', ([, assigned, commits]) => {
  const fixture = textareaFixture();
  const { field, handlers, host, control } = fixture;
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  applyBrowserPaste(fixture, 'ABC');
  expect(control.value).toBe('ABC');
  if (assigned !== undefined) {
    field.value = assigned;
    handlers.valueChanged();
    expect(control.value).toBe(assigned);
  }
  handlers.handleBlur({ isTrusted: false });
  expect(host.dispatchEvent).not.toHaveBeenCalled();
  handlers.handleBlur(trustedEvent);
  handlers.handleBlur(trustedEvent);
  expect(host.dispatchEvent).toHaveBeenCalledTimes(commits);
});

it('S13 S20 a same-value form reset leaves the next blur silent', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  host.getAttribute.mockReturnValue('A');
  field.value = 'B';
  handlers.valueChanged();
  control.value = 'A';
  handlers.handleInput(editingEvent('insertText'));

  field.formResetCallback();
  handlers.handleBlur(trustedEvent);

  expect(field.value).toBe('A');
  expect(internals.setFormValue).toHaveBeenLastCalledWith('A');
  expect(host.dispatchEvent).not.toHaveBeenCalled();
});

it('S6 counts normalized host writes when native length flags are clear', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.minlength = 3;
  field.maxlength = 3;
  control.value = 'AB';
  control.validity.tooShort = true;
  handlers.handleInput(editingEvent('insertText'));
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true, tooLong: false }),
    'Enter at least 3 characters.',
    control,
  );
  control.validity.tooShort = false;
  field.value = 'A\r\nB';
  handlers.valueChanged();
  expect(field.value).toBe('A\nB');
  expect(internals.setFormValue).toHaveBeenLastCalledWith('A\nB');
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: false, tooLong: false }),
    '',
    control,
  );
  field.value = 'A\r\n';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true, tooLong: false }),
    'Enter at least 3 characters.',
    control,
  );
});

it('S6 preserves the browser minimum message and honors a localized host override', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.minlength = 3;
  control.value = 'AB';
  control.validity.tooShort = true;
  control.validationMessage = 'Escribe al menos 3 caracteres.';
  handlers.handleInput(editingEvent('insertText'));
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true }),
    control.validationMessage,
    control,
  );
  field.errorText = 'Añade más texto.';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true }),
    field.errorText,
    control,
  );
});

it('S5 S6 localizes native-paste and assigned-draft errors in a Spanish form', () => {
  const fixture = textareaFixture();
  const { field, handlers, host, control, internals } = fixture;
  host.matches.mockImplementation((selector) => selector === ':lang(es)');
  field.maxlength = 3;
  field.minlength = 3;
  field.maxlengthMode = 'hard';

  control.validity.tooShort = true;
  applyBrowserPaste(fixture, 'AB');

  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true }),
    'Escribe al menos 3 caracteres.',
    control,
  );
  field.value = 'ABCD';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooLong: true }),
    'Acorta el texto para ajustarte al límite de caracteres.',
    control,
  );
  field.maxlengthErrorText = 'El texto supera el límite.';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooLong: true }),
    field.maxlengthErrorText,
    control,
  );
  field.value = '';
  field.required = true;
  control.validity.valueMissing = true;
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ valueMissing: true }),
    'Completa este campo.',
    control,
  );
});

it('S29 replaces {max} in a maximum message for a language Kimen does not ship', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  host.matches.mockImplementation((selector) => selector === ':lang(fr)');
  field.maxlength = 3;
  field.value = 'ABCD';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooLong: true }),
    'Shorten the text to fit the character limit.',
    control,
  );
  field.maxlengthErrorText = 'Raccourcissez le texte à {max} caractères ({max} max).';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooLong: true }),
    'Raccourcissez le texte à 3 caractères (3 max).',
    control,
  );
});

it('S5 keeps an explicit maximum message verbatim in a Spanish form', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  host.matches.mockImplementation((selector) => selector === ':lang(es)');
  field.maxlength = 3;
  field.value = 'ABCD';

  for (const [maxlengthErrorText, expected] of [
    [
      'Shorten the text to fit the character limit.',
      'Shorten the text to fit the character limit.',
    ],
    ['  El texto supera el límite.  ', '  El texto supera el límite.  '],
    [' ', 'Acorta el texto para ajustarte al límite de caracteres.'],
    [undefined, 'Acorta el texto para ajustarte al límite de caracteres.'],
  ] as const) {
    field.maxlengthErrorText = maxlengthErrorText;
    handlers.valueChanged();
    expect(internals.setValidity).toHaveBeenLastCalledWith(
      expect.objectContaining({ tooLong: true }),
      expected,
      control,
    );
  }
});

it('S5 refreshes an existing length error when the nearest language changes', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  const activeObservers = new Map<object, () => void>();
  const ancestor = { hasAttribute: () => true };
  let language = 'en';
  Reflect.set(host, 'hasAttribute', () => false);
  Reflect.set(host, 'parentElement', ancestor);
  host.matches.mockImplementation((selector) => selector === `:lang(${language})`);
  vi.stubGlobal(
    'MutationObserver',
    class {
      constructor(private readonly callback: () => void) {}
      observe(element: object): void {
        activeObservers.set(element, this.callback);
      }
      disconnect(): void {
        activeObservers.clear();
      }
    },
  );
  handlers.connectedCallback();
  field.maxlength = 3;
  field.value = 'ABCD';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooLong: true }),
    'Shorten the text to fit the character limit.',
    control,
  );

  language = 'es';
  internals.reportValidity.mockImplementationOnce(() => {
    expect(internals.setValidity).toHaveBeenLastCalledWith(
      expect.objectContaining({ tooLong: true }),
      'Acorta el texto para ajustarte al límite de caracteres.',
      control,
    );
    return false;
  });
  expect(field.reportValidity()).toBe(false);
  activeObservers.get(ancestor)?.();

  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooLong: true }),
    'Acorta el texto para ajustarte al límite de caracteres.',
    control,
  );
  handlers.disconnectedCallback();
  expect(activeObservers.size).toBe(0);
});
