import material3Css from '@kimen/tokens/css/material3?raw';
import onmarsCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { KiPromptSuggestDetail } from '../src/components/ki-prompt-input/ki-prompt-input.mentions';
import { defineAllComponents } from './all-components';
import { fixtureFor } from './visual/galleries';

const stylesheet = document.createElement('style');
const themeRoot = document.createElement('section');
const ancestor = document.createElement('div');

beforeAll(() => {
  stylesheet.textContent = onmarsCss + material3Css;
  document.head.append(stylesheet);
  themeRoot.append(ancestor);
  document.body.append(themeRoot);
  defineAllComponents();
});

afterEach(() => {
  ancestor.replaceChildren();
  ancestor.removeAttribute('style');
  ancestor.removeAttribute('data-ki-theme');
});

afterAll(() => {
  themeRoot.remove();
  stylesheet.remove();
});

const color = ['rgb(21, 86, 137)', 'rgb(21, 86, 137)'] as const;
const radius = ['23px', '23px'] as const;
const inset = ['29px', '29px'] as const;
const shadow = ['rgb(21, 86, 137) 2px 3px 4px 5px', 'rgb(21, 86, 137) 2px 3px 4px 5px'] as const;

const witnesses = [
  ['ki-ai-label', 'ai-label-bg', '[part="label"]', 'background-color', color],
  ['ki-artifact', 'artifact-bg', '[part="frame"]', 'background-color', color],
  ['ki-artifact', 'code-bg', '.tile', 'background-color', color],
  ['ki-audio', 'audio-radius', '[part="player"]', 'border-top-left-radius', radius],
  ['ki-board-column', 'board-column-bg', '[part="lane"]', 'background-color', color],
  ['ki-calendar', 'calendar-bg', '.calendar', 'background-color', color],
  ['ki-carousel', 'carousel-control-icon-size', '[part="next"] ki-icon', 'font-size', radius],
  ['ki-citation', 'citation-preview-radius', '[part="preview"]', 'border-top-left-radius', radius],
  ['ki-citation', 'citation-preview-shadow', '[part="preview"]', 'box-shadow', shadow],
  ['ki-code-block', 'code-bg', '[part="figure"]', 'background-color', color],
  ['ki-code-block', 'code-radius', '[part="figure"]', 'border-top-left-radius', radius],
  ['ki-confirmation', 'confirmation-bg', '[part="group"]', 'background-color', color],
  ['ki-confirmation', 'confirmation-border', '[part="group"]', 'border-top-color', color],
  ['ki-confirmation', 'confirmation-radius', '[part="group"]', 'border-top-left-radius', radius],
  ['ki-context-meter', 'context-meter-trigger-fg', '[part="trigger"]', 'color', color],
  ['ki-conversation-list', 'conversation-list-bg', 'nav', 'background-color', color],
  ['ki-details', 'details-bg', '.panel', 'background-color', color],
  ['ki-details', 'details-padding', 'summary', 'padding-inline-start', inset],
  ['ki-details', 'details-summary-padding-block', 'summary', 'padding-block-start', inset],
  ['ki-diff', 'diff-bg', '[part="frame"]', 'background-color', color],
  ['ki-diff', 'code-radius', '[part="frame"]', 'border-top-left-radius', radius],
  ['ki-filter-bar', 'filter-bar-radius', '[part="bar"]', 'border-top-left-radius', radius],
  ['ki-filter-bar', 'chip-radius', 'ki-chip >> [part="remove"]', 'border-top-left-radius', radius],
  ['ki-json-viewer', 'json-viewer-bg', '[part="frame"]', 'background-color', color],
  ['ki-json-viewer', 'code-radius', '[part="frame"]', 'border-top-left-radius', radius],
  ['ki-markdown', 'markdown-bg', '[part="content"]', 'background-color', color],
  ['ki-plan', 'plan-radius', '[part="card"]', 'border-top-left-radius', radius],
  ['ki-prompt-input', 'prompt-input-radius', '[part="field"]', 'border-top-left-radius', radius],
  ['ki-prompt-input', 'button-ghost-neutral-rest-fg', '[part="attach"]', 'color', color],
  ['ki-reasoning', 'reasoning-bg', 'details', 'background-color', color],
  ['ki-sources', 'sources-summary-radius', '[part="summary"]', 'border-top-left-radius', radius],
  ['ki-stat', 'stat-bg', '[part="card"]', 'background-color', color],
  ['ki-stat', 'stat-radius', '[part="card"]', 'border-top-left-radius', radius],
  ['ki-table', 'table-focus-radius', 'th[data-sort] button', 'border-top-left-radius', radius],
  ['ki-terminal', 'terminal-bg', '[part="frame"]', 'background-color', color],
  ['ki-terminal', 'code-radius', '[part="frame"]', 'border-top-left-radius', radius],
  [
    'ki-test-results',
    'test-results-panel-radius',
    '[part="panel"]',
    'border-top-left-radius',
    radius,
  ],
  [
    'ki-test-results',
    'button-toggle-radius',
    '.filters ki-button:not([selected]) >> [part="button"]',
    'border-top-left-radius',
    radius,
  ],
  [
    'ki-tool-call',
    'tool-call-code-bg',
    'ki-code-block >> [part="figure"]',
    'background-color',
    color,
  ],
  ['ki-tool-call', 'tool-call-bg', '[part="disclosure"]', 'background-color', color],
  ['ki-tool-call', 'tool-call-radius', '[part="disclosure"]', 'border-top-left-radius', radius],
  ['ki-transcript', 'input-sm-font-size', 'ki-input >> [part="input"]', 'font-size', radius],
  ['ki-transcript', 'transcript-panel-radius', '[part="panel"]', 'border-top-left-radius', radius],
  ['ki-video', 'video-frame-radius', '[part="frame"]', 'border-top-left-radius', radius],
  ['ki-workflow', 'workflow-canvas-bg', '[part="canvas"]', 'background-color', color],
  [
    'ki-writing-assistant',
    'writing-assistant-toolbar-bg',
    '[part="toolbar"]',
    'background-color',
    color,
  ],
] as const;

function paintedPart(component: string, path: string): HTMLElement | null {
  let matches = [...ancestor.querySelectorAll<HTMLElement>(component)];
  for (const selector of path.split(' >> ')) {
    matches = matches.flatMap((parent) => [
      ...(parent.shadowRoot?.querySelectorAll<HTMLElement>(selector) ?? []),
      ...parent.querySelectorAll<HTMLElement>(selector),
    ]);
  }
  return matches[0] ?? null;
}

const themes = ['onmars', 'material3'] as const;
const fixtures: Partial<Record<(typeof witnesses)[number][0], string>> = {
  'ki-plan': '<ki-plan heading="Report"><ki-plan-step>Check totals</ki-plan-step></ki-plan>',
  'ki-reasoning': '<ki-reasoning status="done" open><p>Check totals</p></ki-reasoning>',
  'ki-table':
    '<ki-table><table><thead><tr><th data-sort="name"><button>Name</button></th></tr></thead><tbody><tr><td>Report</td></tr></tbody></table></ki-table>',
  'ki-tool-call':
    '<ki-tool-call name="run_tests" status="done" open><ki-code-block slot="output" copyable="false">Result</ki-code-block></ki-tool-call>',
};

it.each(themes.flatMap((theme) => witnesses.map((witness) => [theme, ...witness] as const)))(
  '%s %s paints the ancestor override for --ki-%s',
  async (theme, component, name, part, property, [value, expected]) => {
    themeRoot.dataset.kiTheme = theme;
    ancestor.innerHTML = fixtures[component] ?? fixtureFor(component).gallery.html;
    const painted = () => paintedPart(component, part);

    await expect.poll(painted).not.toBeNull();
    ancestor.style.setProperty(`--ki-${name}`, value);

    await expect
      .poll(() => getComputedStyle(painted() ?? ancestor).getPropertyValue(property))
      .toBe(expected);
  },
);

it('switches disclosure layout at the nearest theme root', async () => {
  themeRoot.dataset.kiTheme = 'material3';
  ancestor.dataset.kiTheme = 'onmars';
  ancestor.innerHTML = fixtures['ki-tool-call'] ?? '';
  const display = () =>
    getComputedStyle(paintedPart('ki-tool-call', '.identity') ?? ancestor).display;

  await expect.poll(display).toBe('flex');
  ancestor.dataset.kiTheme = 'material3';

  await expect.poll(display).toBe('grid');
});

it.each(themes)('%s keeps attachment hover tokens inherited from the app', async (theme) => {
  themeRoot.dataset.kiTheme = theme;
  ancestor.innerHTML = '<ki-prompt-input label="Draft" accept=".csv"></ki-prompt-input>';
  ancestor.style.setProperty('--ki-button-ghost-neutral-hover-bg', 'rgb(25, 82, 166)');
  ancestor.style.setProperty('--ki-button-ghost-neutral-hover-fg', 'rgb(245, 231, 205)');
  const attach = page.elementLocator(ancestor).getByRole('button', { name: 'Attach files' });

  await userEvent.hover(attach);
  await expect
    .poll(() => getComputedStyle(attach.element()).backgroundColor)
    .toBe('rgb(25, 82, 166)');
  await expect.poll(() => getComputedStyle(attach.element()).color).toBe('rgb(245, 231, 205)');
});

it.each(themes)('%s keeps selected mention colours inherited from the app', async (theme) => {
  themeRoot.dataset.kiTheme = theme;
  ancestor.innerHTML = '<ki-prompt-input label="Draft"></ki-prompt-input>';
  ancestor.style.setProperty('--ki-combobox-option-active-bg', 'rgb(25, 82, 166)');
  ancestor.style.setProperty('--ki-combobox-option-active-fg', 'rgb(245, 231, 205)');
  ancestor.addEventListener(
    'ki-suggest',
    (event) => {
      const { respond } = (event as CustomEvent<KiPromptSuggestDetail>).detail;
      respond([{ id: 'report', kind: 'file', label: 'report.csv' }]);
    },
    { once: true },
  );
  const editor = page.elementLocator(ancestor).getByRole('textbox');
  const mention = page.elementLocator(ancestor).getByRole('option', { selected: true });

  await userEvent.fill(editor, '@r');
  await expect.element(mention).toBeVisible();
  expect(getComputedStyle(mention.element()).backgroundColor).toBe('rgb(25, 82, 166)');
  expect(getComputedStyle(mention.element()).color).toBe('rgb(245, 231, 205)');
});
