/** Self-contained Playwright evaluation function. Read each native control in place. */
export function formSnapshot(browserDocument = globalThis.document, emulateAssociation = false) {
  const view = browserDocument.defaultView;
  const validityFlags = [
    'badInput',
    'customError',
    'patternMismatch',
    'rangeOverflow',
    'rangeUnderflow',
    'stepMismatch',
    'tooLong',
    'tooShort',
    'typeMismatch',
    'valueMissing',
    'valid',
  ];

  // The server-side test DOM does not implement external form ownership or
  // fieldset exemptions. Browsers supply both through their native APIs.
  function owner(field) {
    return field.hasAttribute('form')
      ? browserDocument.getElementById(field.getAttribute('form'))
      : field.closest('form');
  }

  function disabled(field) {
    if (field.disabled) return true;
    for (let child = field, parent; (parent = child.parentElement); child = parent) {
      if (parent.localName !== 'fieldset' || !parent.disabled) continue;
      const legend = Array.from(parent.children).find((element) => element.localName === 'legend');
      if (child !== legend) return true;
    }
    return false;
  }

  function submitted(field) {
    if (!field.name || disabled(field)) return [];
    if (field.localName === 'button' || /^(button|submit|reset|image)$/u.test(field.type))
      return [];
    if (/^(radio|checkbox)$/u.test(field.type) && !field.checked) return [];
    if (field.localName === 'select') {
      return Array.from(field.selectedOptions)
        .filter((option) => !option.disabled && !option.closest('optgroup[disabled]'))
        .map((option) => [field.name, option.value]);
    }
    return [[field.name, field.value]];
  }

  const candidates = emulateAssociation
    ? Array.from(browserDocument.querySelectorAll('input, textarea, select, button'))
    : [];

  return Array.from(browserDocument.forms)
    .filter((form) => form.hasAttribute('data-ssr-source'))
    .map((form) => {
      const fields = emulateAssociation
        ? candidates.filter((field) => owner(field) === form)
        : Array.from(form.elements).filter((field) => field.validity);
      const controls = fields.map((field) => ({
        source: field.getAttribute('data-ssr-source'),
        tag: field.localName,
        name: field.name,
        willValidate: field.willValidate && (!emulateAssociation || !disabled(field)),
        validity: validityFlags.filter((flag) => field.validity[flag]),
      }));
      return {
        source: form.getAttribute('data-ssr-source'),
        valid: emulateAssociation
          ? controls.every((field) => !field.willValidate || field.validity.includes('valid'))
          : form.checkValidity(),
        controls,
        entries: emulateAssociation
          ? fields.flatMap(submitted)
          : Array.from(new view.FormData(form), ([name, value]) => [
              name,
              typeof value === 'string'
                ? value
                : { name: value.name, size: value.size, type: value.type },
            ]),
      };
    });
}

export function nativeFormValidity(document, html) {
  document.body.innerHTML = html;
  return formSnapshot(document, true);
}

export function receivingFormValidity(document, html) {
  document.body.innerHTML =
    '<form data-ssr-source="receiver"><input name="existing" required value="Saved"></form>';
  const receiver = document.body.firstElementChild;
  const fragment = document.createElement('template');
  fragment.innerHTML = html;
  // Parse the fragment independently, then insert it. In particular this
  // preserves any native forms inside the supplied fragment.
  receiver.append(fragment.content);
  return formSnapshot(document, true)[0];
}
