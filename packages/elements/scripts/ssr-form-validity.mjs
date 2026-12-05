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

/** Snapshot native form association and constraint validation before registration. */
export function nativeFormValidity(document, html) {
  document.body.innerHTML = html;
  for (const field of document.querySelectorAll('[form]')) {
    if (!field.validity) continue;
    const id = field.getAttribute('form');
    const target = id && document.getElementById(id);
    const owner = target?.localName === 'form' ? target : null;
    // Happy DOM prefers the nearest ancestor form over an explicit form ID.
    // Correct its form.elements membership before using its validity engine.
    if (field.closest('form') !== owner) (owner ?? document.body).append(field);
  }
  return Array.from(document.forms)
    .filter((form) => form.hasAttribute('data-ssr-source'))
    .map((form) => ({
      source: form.getAttribute('data-ssr-source'),
      valid: form.checkValidity(),
      controls: Array.from(form.elements)
        .filter((field) => field.validity)
        .map((field) => ({
          source: field.getAttribute('data-ssr-source'),
          tag: field.localName,
          name: field.name,
          willValidate: field.willValidate,
          validity: validityFlags.filter((flag) => field.validity[flag]),
        })),
    }));
}
