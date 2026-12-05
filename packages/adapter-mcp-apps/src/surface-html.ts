import { createHash } from 'node:crypto';

/** The browser must hash the exact text that the builder hashed. */
export function assertSurfaceInline(tag: 'script' | 'style', text: string): void {
  if (text.toLowerCase().includes(`</${tag}`) || text.includes('<!--') || /[\r\0]/u.test(text)) {
    throw new TypeError(`The MCP Apps artifact's ${tag} cannot be inlined verbatim`);
  }
}

function digest(text: string): string {
  return `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
}

export function offlineSurfaceDocument(style: string, script: string, manifestMarkup = ''): string {
  assertSurfaceInline('style', style);
  assertSurfaceInline('script', script);
  // Only the two inline blocks are executable or styleable. No downloads,
  // handlers, in-page evaluation or form submissions are authorized.
  const csp = [
    "default-src 'none'",
    `script-src ${digest(script)}`,
    `style-src ${digest(style)}`,
    'img-src data:',
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>Kimen surface</title>
<style>${style}</style>
</head>
<body>
<div id="kimen-surface"></div>
${manifestMarkup}<script>${script}</script>
</body>
</html>
`;
}
