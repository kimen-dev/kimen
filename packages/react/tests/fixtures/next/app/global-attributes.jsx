import { KiBadge } from '@kimen/react/next';

export function GlobalAttributes({ revised = false }) {
  return (
    <KiBadge
      id="global-attributes"
      hidden={!revised}
      inert={!revised}
      lang="en"
      dir="rtl"
      title={revised ? 'Updated details' : 'Original details'}
      tabIndex={-1}
      aria-label="Status note"
      data-reference="notes"
      draggable={false}
      spellCheck={false}
    >
      Status
    </KiBadge>
  );
}
