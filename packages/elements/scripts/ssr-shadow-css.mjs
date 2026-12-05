import { createHash } from 'node:crypto';

export function linkShadowStyles(html) {
  const sheets = new Map();
  // This experiment only targets Stencil's generated shadow styles. Head
  // sheets and Stencil's annotations keep their positions in the document.
  const output = html.replace(
    /<template shadowrootmode="open"[^>]*>\s*<style\b[^>]*>([\s\S]*?)<\/style>/gu,
    (style, css) => {
      const fingerprint = createHash('sha256').update(css).digest('hex').slice(0, 20);
      const href = `/__kimen_ssr__/shadow/${fingerprint}.css`;
      sheets.set(href, css);
      return style.slice(0, style.indexOf('<style')) + `<link rel="stylesheet" href="${href}">`;
    },
  );
  return { html: output, sheets };
}
