/** Keep a native disclosure toggle made before upgrade unless the host was written meanwhile. */
export function initialDisclosureOpen(panel: HTMLDetailsElement, open: boolean): boolean {
  const snapshot = panel.getAttribute('data-ki-ssr-open');
  if (snapshot === null) return open;
  panel.removeAttribute('data-ki-ssr-open');
  return snapshot === String(open) ? panel.open : open;
}
