import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export const formatted =
  '<p><strong>Kimen 0.8</strong> adds <em>new ways to explain a change</em>.</p><ul><li>Start with a short summary.</li><li>Name the <code>value</code> format.</li></ul><p>Read the <a href="/guide">migration guide</a> before upgrading.</p>';

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

export default {
  width: 920,
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-layout-spacing-xl)">
    <ki-rich-text-editor label="Release notes" data-link-demo value='${formatted}'></ki-rich-text-editor>
    <ki-rich-text-editor label="Summary" placeholder="Write the release notes…" required></ki-rich-text-editor>
    <ki-rich-text-editor label="Review copy" readonly toolbar="bold italic | link" value="<blockquote>Ready for review.</blockquote>"></ki-rich-text-editor>
    <ki-rich-text-editor label="Published" disabled toolbar="bold italic | link" value="<p>Published draft.</p>"></ki-rich-text-editor>
    <ki-rich-text-editor label="Highlights" format="markdown" toolbar="bold italic | h2 ul" value="## Highlights&#10;&#10;- Clearer notes"></ki-rich-text-editor>
    <form><ki-rich-text-editor label="Short summary" maxlength="5" toolbar="bold italic" value="<p>Release</p>" error-text="Shorten the summary to five characters."></ki-rich-text-editor></form>
  </div>`,
  prepare: async (wrapper) => {
    await customElements.whenDefined('ki-rich-text-editor');
    await nextFrame();
    const form = wrapper.querySelector('form');
    if (form) HTMLFormElement.prototype.checkValidity.call(form);
    const demo = wrapper.querySelector('ki-rich-text-editor[data-link-demo]');
    const link = demo?.shadowRoot?.querySelector<HTMLButtonElement>('button[aria-label="Link"]');
    link?.click();
    await nextFrame();
    link?.focus();
  },
} satisfies VisualGallery;
