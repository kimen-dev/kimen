export type SsrMode = 'disabled' | 'delayed' | 'normal';

export const SSR_FIXTURE_PATH = '/__kimen_ssr__/badge';
export const SSR_SCRIPT_PATH = '/__kimen_ssr__/register.js';
export const SSR_ARTIFACT = 'reports/ssr-probe/badge.json';
export const BADGE_HTML = '<ki-badge tone="success">Ready</ki-badge>';
export const SENTINEL_INERT = 'Awaiting enhancement';
const SENTINEL_ENHANCED = 'Enhanced';

// macOS WebKit can omit native buttons without an explicit sequential tab stop.
export const badgeDocument = `<!doctype html>
<html lang="en" data-ki-theme="onmars" data-ki-color-scheme="light">
<head>
  <meta charset="utf-8">
  <title>SSR badge pilot</title>
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="/__kimen_ssr__/core.css">
  <link rel="stylesheet" href="/__kimen_ssr__/badge.css">
  <script type="module" src="${SSR_SCRIPT_PATH}"></script>
</head>
<body>
  <main>
    <p id="script-sentinel">${SENTINEL_INERT}</p>
    <button type="button" tabindex="0">Previous control</button>
    ${BADGE_HTML}
    <button type="button" tabindex="0">Next control</button>
    <a href="#details" tabindex="-1">Read details</a>
    <h1 id="details">Details</h1>
  </main>
</body>
</html>`;

export const badgeRegistration = `import { defineCustomElement } from '@kimen/elements/ki-badge';
const host = document.querySelector('ki-badge[s-id]');
globalThis.__kimenSsrBadgeNodes = { host, part: host?.shadowRoot?.querySelector('[part="badge"]') };
defineCustomElement();
document.getElementById('script-sentinel').textContent = ${JSON.stringify(SENTINEL_ENHANCED)};`;
