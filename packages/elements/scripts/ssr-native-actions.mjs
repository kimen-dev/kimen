export const deferredAction = 'data-ki-ssr-action';
const nativeEditors =
  'a[href], area[href], input, textarea, select, button, summary, audio[controls], video[controls], [contenteditable="true"]';

function targetInRoot(control, reference) {
  if (!reference) return null;
  const root = control.getRootNode();
  return Array.from(root.querySelectorAll('[id]')).find((candidate) => candidate.id === reference);
}

/** Identify server-rendered controls that require their component to register. */
export function needsEnhancement(control, host) {
  if (control.hasAttribute('disabled') || control.hasAttribute('inert')) return false;
  const { localName } = control;
  if (localName === 'button') {
    for (const reference of ['popovertarget', 'commandfor']) {
      const target = targetInRoot(control, control.getAttribute(reference));
      if (target?.hasAttribute('popover')) return false;
      if (reference === 'commandfor' && target?.localName === 'dialog') return false;
    }
    const type = control.getAttribute('type')?.toLowerCase();
    if (type === 'button') return true;
    const form = control.hasAttribute('form')
      ? targetInRoot(control, control.getAttribute('form'))
      : control.closest('form');
    return form?.localName !== 'form';
  }
  if (control.matches(nativeEditors) || control.querySelector(nativeEditors)) return false;
  // A row can expose a native link or editor as well as an enhanced action.
  if (
    !/^(button|combobox|link|menuitem(?:checkbox|radio)?|option|radio|switch|tab|treeitem)$/u.test(
      control.getAttribute('role') ?? '',
    )
  )
    return false;
  if (!host?.shadowRoot) return true;
  const slots = new Set(
    Array.from(control.querySelectorAll('slot'), (slot) => slot.getAttribute('name') ?? ''),
  );
  return !Array.from(host.children).some(
    (child) =>
      slots.has(child.getAttribute('slot') ?? '') &&
      (child.matches(nativeEditors) || child.querySelector(nativeEditors)),
  );
}

export function disableScriptedAction(control) {
  control.setAttribute(deferredAction, '');
  if (control.localName === 'button') {
    control.setAttribute('disabled', '');
  } else {
    control.setAttribute('aria-disabled', 'true');
    control.setAttribute('tabindex', '-1');
  }
}
