// @spec:291-html-doc-examples
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import toasterWorkshop from '../docs/components/toaster.mdx?raw';
import { axeKnownFindings } from './axe-known-findings';
import { exampleCodeBlocks } from './doc-example-markdown';
import { reactGuideFile, reactGuideFiles } from './doc-react-guide';

// The published page, read like the guide below: a glob keeps the docs site
// out of this package's build graph (a direct import made a task cycle).
const [toasterDocs = ''] = Object.values(
  import.meta.glob<string>('../../../site/docs/src/content/docs/components/toaster.mdx', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
);

const files = {
  ...reactGuideFiles,
  ...import.meta.glob<string>('../src/components/*/usage/examples.md', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
  ...import.meta.glob<string>('../../animation/src/components/*/usage/examples.md', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
  ...import.meta.glob<string>('../../../site/docs/src/content/docs/guides/your-theme.mdx', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
  ...import.meta.glob<string>('../../../site/docs/src/content/docs/guides/your-components.mdx', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
};
const examples = Object.entries(files)
  .sort(([first], [second]) => first.localeCompare(second))
  .flatMap(([path, markdown]) => {
    // No relative literal here: select-affected reads quoted ../ paths as inputs.
    const file = path
      .replace(/^\.\.\/\.\.\/\.\.\//u, '')
      .replace(/^\.\.\/\.\.\//u, 'packages/')
      .replace(/^\.\.\//u, 'packages/elements/');
    const blocks = exampleCodeBlocks(markdown);
    const setupBlocks = blocks
      .filter(({ lang, meta }) => lang === 'js' && meta === 'setup')
      .map(({ value }) => value);
    return blocks
      .filter(({ lang }) => lang === 'html')
      .map(({ value }, index) => ({
        name: `${file} (HTML block ${String(index + 1)})`,
        file,
        block: index + 1,
        html: value,
        setup: setupBlocks.join('\n'),
        setupBlocks,
      }));
  });

it('S1: discovers published HTML blocks', () => {
  expect(examples.length).toBeGreaterThan(0);
  expect(examples.some(({ file }) => file === reactGuideFile)).toBe(true);
});

it.each([
  { surface: 'docs site', markdown: toasterDocs },
  { surface: 'workshop', markdown: toasterWorkshop },
])(
  'the $surface toaster snippet raises a toast when registration follows HTML parsing',
  async ({ markdown }) => {
    const snippet = exampleCodeBlocks(markdown).find(({ lang }) => lang === 'html');
    if (!snippet) throw new Error('Missing published toaster snippet');

    const verifyToast = `
    window.kimenDocExampleSetup = (async () => {
      await Promise.all(['ki-toaster', 'ki-toast'].map(tag => customElements.whenDefined(tag)));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const toast = document.querySelector('ki-toaster > ki-toast');
      if (!toast?.textContent.includes('Workspace settings are up to date.')) {
        throw new Error('The published snippet did not raise its toast');
      }
    })();
  `;
    expect(await commands.auditDocExample(snippet.value, verifyToast)).toEqual([]);
  },
  20_000,
);

const sourcesDocs = import.meta.glob<string>(
  '../src/components/{ki-citation,ki-source}/docs/site.mdx',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

it.each(['ki-citation', 'ki-source'])('links from the %s docs to the Sources page', (tag) => {
  const markdown = sourcesDocs[`../src/components/${tag}/docs/site.mdx`] ?? '';
  const href = /\[Sources disclosure\]\(([^)]+)\)/u.exec(markdown)?.[1];
  expect(new URL(href ?? '', `https://kimen.dev/docs/components/${tag.slice(3)}/`).pathname).toBe(
    '/docs/components/sources/',
  );
});

it('S3: every reviewed axe entry refers to a published HTML block', () => {
  expect(
    axeKnownFindings.filter(
      ({ file, block }) =>
        !examples.some((example) => example.file === file && example.block === block),
    ),
  ).toEqual([]);
});

it('S1: loads the Vite client without HMR errors and reports the example error', async () => {
  const issues = await commands.auditDocExample(`
    <p>Example content</p>
    <script type="module">
      import '/@vite/client';
      console.error('[vite] failed to connect to websocket. Example diagnostic');
    </script>
  `);
  expect(issues).toEqual([
    'Console error: [vite] failed to connect to websocket. Example diagnostic',
  ]);
});

it('S1: runs the authored setup module before auditing the rendered example', async () => {
  const issues = await commands.auditDocExample(
    '<button id="action" type="button"></button>',
    "document.querySelector('#action').textContent = 'Save';",
  );
  expect(issues).toEqual([]);
});

it('S1: reports an error after an inline module awaits setup', async () => {
  const issues = await commands.auditDocExample(`
    <p>Example content</p>
    <script type="module">
      await new Promise(resolve => setTimeout(resolve, 750));
      throw new Error('module setup failed');
    </script>
  `);
  expect(issues).toContain('Page error: module setup failed');
});

it('S1: awaits setup registered by an example before closing its page', async () => {
  const issues = await commands.auditDocExample(`
    <p>Example content</p>
    <script>
      window.kimenDocExampleSetup = {
        then(_, reject) {
          queueMicrotask(() => reject(new Error('registered setup failed')));
        }
      };
    </script>
  `);
  expect(issues).toContain('Page error: registered setup failed');
});

function expectSingleTimerError(issues: readonly string[], message: string): void {
  // Playwright's clock stays installed after earlier specs and logs timer exceptions to the console.
  expect(issues).toHaveLength(1);
  const [issue] = issues;
  expect(issue).toMatch(/^(?:Page error: |Console error: Error: )/u);
  expect(issue).toContain(message);
}

it('S1 S4: reports an error in a detached 2000 ms startup timeout', async () => {
  const issues = await commands.auditDocExample(`
    <p>Example content</p>
    <script>setTimeout(() => { throw new Error('delayed setup failed'); }, 2000);</script>
  `);
  expectSingleTimerError(issues, 'delayed setup failed');
});

it('S1 S4: reports a detached error from an imported example helper under an icons folder', async () => {
  const issues = await commands.auditDocExample(
    '<p>Example content</p>',
    "import '/scripts/fixtures/examples/icons/doc-example-delayed-error.js';",
  );
  expectSingleTimerError(issues, 'imported helper startup failed');
});

it('S4: awaits successful example timers before inspecting the rendered content', async () => {
  const issues = await commands.auditDocExample(`
    <button id="action" type="button"></button>
    <script type="module">
      const interval = setInterval(() => {
        clearInterval(interval);
        requestAnimationFrame(() => {
          setTimeout(() => { document.querySelector('#action').textContent = 'Save'; }, 20);
        });
      }, 200);
    </script>
  `);
  expect(issues).toEqual([]);
});

it('S4: reports the listener error when an unavailable tour ends during startup', async () => {
  const issues = await commands.auditDocExample(`
    <ki-tour open><ki-tour-step for="missing" heading="First step">Tour text</ki-tour-step></ki-tour>
    <script>
      document.querySelector('ki-tour').addEventListener('ki-tour-end', () => {
        throw new Error('tour end listener failed');
      });
    </script>
  `);
  expectSingleTimerError(issues, 'tour end listener failed');
});

it.each(['0', '', 'Infinity', 'Number.EPSILON'])(
  'S4: a recurring interval with delay %j lets a later timeout run',
  async (delay) => {
    expect(
      await commands.auditDocExample(`
    <button id="action" type="button"></button>
    <script>
      setInterval(() => {}, ${delay});
      setTimeout(() => { document.querySelector('#action').textContent = 'Save'; }, 100);
    </script>
  `),
    ).toEqual([]);
  },
  20_000,
);

it('S4: keeps a positive interval ahead of a later timeout', async () => {
  expect(
    await commands.auditDocExample(`
    <p>Example content</p>
    <script>
      let first;
      const interval = setInterval(() => {
        first = 'interval';
        clearInterval(interval);
      }, 1);
      setTimeout(() => {
        if (first !== 'interval') throw new Error('positive timer delays were reordered');
      }, 3);
    </script>
  `),
  ).toEqual([]);
});

it('S4: reports an error on the second tick of a repeating interval', async () => {
  const issues = await commands.auditDocExample(`
    <p>Example content</p>
    <script>
      let ticks = 0;
      setInterval(() => {
        if (++ticks === 2) throw new Error('second interval tick failed');
      }, 1000);
    </script>
  `);
  expectSingleTimerError(issues, 'second interval tick failed');
});

it('S4: preserves the receiver and reports two errors from one repeating interval', async () => {
  const issues = await commands.auditDocExample(`
    <p>Example content</p>
    <script>
      setTimeout(function (expected) {
        'use strict';
        if (this !== expected) throw new Error('wrong timer receiver');
      }, 50, window);
      let ticks = 0;
      const interval = setInterval(() => {
        if (++ticks === 2) clearInterval(interval);
        throw new Error('repeating error');
      }, 100);
    </script>
  `);
  expect(issues).toEqual([
    'Page error: repeating error',
    'Page error: repeating error (occurrence 2)',
  ]);
});

it.each([
  [
    'frames',
    `requestAnimationFrame(() => { throw new Error('first'); });
   requestAnimationFrame(() => { throw new Error('second'); });`,
  ],
  [
    'string timers',
    `setTimeout("throw new Error('first');", 5);
   const timer = setInterval("clearInterval(timer); throw new Error('second');", 10);`,
  ],
])('S4: reports both startup errors from %s', async (_path, script) => {
  const issues = await commands.auditDocExample(`<p>Example content</p><script>${script}</script>`);
  expect(issues.filter((issue) => issue.startsWith('Page error:'))).toEqual([
    'Page error: first',
    'Page error: second',
  ]);
});

it('S4: reports the delay of startup work pending at the five-second cap', async () => {
  const issues = await commands.auditDocExample(`
    <p>Example content</p>
    <script>setTimeout(() => {}, 6000);</script>
  `);
  expect(issues).toEqual(['Detached startup work: setTimeout (6000 ms)']);
});

it('S3: audits example content appended outside the snippet', async () => {
  const issues = await commands.auditDocExample(`
    <span>Example content</span>
    <script>document.body.append(document.createElement('button'));</script>
  `);
  expect(issues).toEqual(expect.arrayContaining([expect.stringContaining('axe button-name')]));
});

it('S3: reports the app shell skip link when activation leaves focus on the link', async () => {
  const shell = examples.find(({ name }) =>
    name.endsWith('/ki-app-shell/usage/examples.md (HTML block 1)'),
  );
  if (!shell) throw new Error('Missing app shell example');

  const preventSkip = `
    document.addEventListener('click', event => {
      const link = event.composedPath()[0];
      if (link instanceof HTMLAnchorElement && link.matches('a[part="skip"][href="#main"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  `;
  expect(await commands.auditDocExample(shell.html, preventSkip)).toEqual([
    expect.stringContaining('axe region on ki-app-shell,a[part="skip"]'),
  ]);
});

it('S3: reports other content outside landmarks beside a working app shell skip link', async () => {
  const shell = examples.find(({ name }) =>
    name.endsWith('/ki-app-shell/usage/examples.md (HTML block 1)'),
  );
  if (!shell) throw new Error('Missing app shell example');

  const addOutsideContent = `
    const outside = document.createElement('p');
    outside.id = 'outside-landmarks';
    outside.textContent = 'Content outside the application';
    document.body.append(outside);
  `;
  expect(await commands.auditDocExample(shell.html, addOutsideContent)).toEqual([
    expect.stringContaining('axe region on #outside-landmarks'),
  ]);
});

it('S3: reports an unlisted non-SVG contrast finding', async () => {
  const issues = await commands.auditDocExample(`
    <p style="background-image:linear-gradient(white,black);color:#666">Example text</p>
  `);
  expect(issues).toEqual(
    expect.arrayContaining([expect.stringContaining('color-contrast/bgGradient')]),
  );
});

const nestedKeycaps = '<ki-card><ki-kbd keys="Cmd+↑+↓"></ki-kbd></ki-card>';

it('S3: accepts measured keycap contrast inside another component', async () => {
  expect(await commands.auditDocExample(nestedKeycaps)).toEqual([]);
});

it('S3: reports modifiers and arrows whose keycap ink has low contrast', async () => {
  const lowInk = nestedKeycaps.replaceAll(
    '<ki-kbd ',
    '<ki-kbd style="--ki-kbd-cap-fg: var(--ki-kbd-cap-bg)" ',
  );
  const issues = await commands.auditDocExample(lowInk);
  expect(issues.filter((issue) => issue.includes('color-contrast/nonBmp'))).toHaveLength(3);
});

function processDiagramExample() {
  const diagram = examples.find(({ name }) =>
    name.endsWith('/ki-diagram/usage/examples.md (HTML block 1)'),
  );
  if (!diagram) throw new Error('Missing process diagram example');
  return diagram.html;
}

it('S3: accepts measured diagram contrast without a reviewed entry', async () => {
  expect(await commands.auditDocExample(processDiagramExample())).toEqual([]);
});

it('S3: reports diagram text whose ink has low contrast against the box fill', async () => {
  const diagram = processDiagramExample().replaceAll(
    '<ki-diagram ',
    '<ki-diagram style="--ki-diagram-node-fg: var(--ki-diagram-node-bg)" ',
  );
  const issues = await commands.auditDocExample(diagram);
  expect(issues).toContainEqual(expect.stringMatching(/color-contrast.*ki-diagram.*text\[x=/u));
});

it('S3: renders the labelled warning glyph with its documented setup', async () => {
  const warning = examples.find(({ name }) =>
    name.endsWith('/ki-icon/usage/examples.md (HTML block 2)'),
  );
  if (!warning) throw new Error('Missing warning icon example');

  const expectedGlyph = { label: 'Warning' };
  const withoutSetup = await commands.auditDocExample(warning.html, undefined, expectedGlyph);
  expect(withoutSetup).toContain('Missing visible glyph labelled "Warning"');
  expect(await commands.auditDocExample(warning.html, warning.setup, expectedGlyph)).toEqual([]);
});

it('S1: loads the bell glyph inside the example notification button', async () => {
  const header = examples.find(({ name }) =>
    name.endsWith('/ki-top-nav/usage/examples.md (HTML block 1)'),
  );
  if (!header) throw new Error('Missing top nav header example');

  const expectedGlyph = { label: 'Notifications, 3 unread', name: 'bell' };
  expect(await commands.auditDocExample(header.html, undefined, expectedGlyph)).toContain(
    'Missing visible glyph labelled "Notifications, 3 unread"',
  );
  expect(await commands.auditDocExample(header.html, header.setup, expectedGlyph)).toEqual([]);
});

it('S3: renders the steps configured by the workflow example on load', async () => {
  const workflow = examples.find(({ name }) =>
    name.endsWith('/ki-workflow/usage/examples.md (HTML block 1)'),
  );
  if (!workflow) throw new Error('Missing workflow example');

  const verifySteps = `
    window.kimenDocExampleSetup = (async () => {
      await customElements.whenDefined('ki-workflow');
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const graph = document.querySelector('ki-workflow').shadowRoot;
      if (!graph.querySelector('[data-step="ticket"]') || !graph.querySelector('[data-step="route"]')) {
        throw new Error('The workflow example did not render its configured steps');
      }
    })();
  `;
  expect(await commands.auditDocExample(workflow.html, verifySteps)).toEqual([]);
});

it('S1 S2 S3: guides/your-components upgrades, projects slots and audits expanded disclosures', async () => {
  const disclosure = examples.find(({ file }) => file.endsWith('/guides/your-components.mdx'));
  if (!disclosure) throw new Error('Missing consumer disclosure example');

  const verifyDisclosure = `
    const offered = tool.artifact.inputSchema.$defs.node.anyOf;
    if (offered.length !== 1 || offered[0].$ref !== '#/$defs/' + tag) {
      throw new Error('The tool must offer only the registered disclosure');
    }
    if (!(standardSurface.firstElementChild instanceof ExampleDisclosure)) {
      throw new Error('The advertised disclosure did not upgrade');
    }

    const authored = document.querySelector(tag);
    const assigned = new Map(Array.from(authored.shadowRoot.querySelectorAll('slot'),
      (slot) => [slot.name, slot.assignedElements()]));
    const projectedNames = new Set();
    for (const child of authored.children) {
      if (!Object.hasOwn(entry.slots, child.slot) || !assigned.get(child.slot)?.includes(child)) {
        throw new Error('The authored disclosure has an unrecognized or unprojected slot');
      }
      projectedNames.add(child.slot);
    }
    if (Object.keys(entry.slots).some((name) => !projectedNames.has(name))) {
      throw new Error('The authored disclosure must exercise each declared slot');
    }

    for (const surface of [standardSurface, restrictedSurface]) {
      const details = surface.firstElementChild.shadowRoot.querySelector('details');
      const content = details.querySelector('slot:not([name])').parentElement;
      if (content.getClientRects().length) throw new Error('Closed disclosure content has a painted box');
      details.open = true;
      if (!content.getClientRects().length) throw new Error('Expanded disclosure content is missing');
    }
  `;
  expect(
    await commands.auditDocExample(disclosure.html, `${disclosure.setup}\n${verifyDisclosure}`),
  ).toEqual([]);
}, 20_000);

function verifiedThemeSetup(setupBlocks: readonly string[]): string {
  const [styles, registration] = setupBlocks;
  if (!styles || !registration || setupBlocks.length !== 2) {
    throw new Error('Expected the theme guide’s split-sheet and registration setup blocks');
  }

  // Static imports load the documented modules. Check the fallback before
  // the guide calls defineButton() and defineLink(), with no fixture defaults.
  const verifyFallback = `
    const hostButton = document.querySelector('ki-button:not(:defined)');
    const nativeFallback = document.querySelector('ki-link:not(:defined) > a[href="#delivery-details"]');
    if (!hostButton || !nativeFallback?.getClientRects().length ||
        !document.getElementById('delivery-details') ||
        !(parseFloat(getComputedStyle(nativeFallback).textDecorationThickness) > 0)) {
      throw new Error('Expected a visible native link styled by the documented sheets before registration');
    }
    if (!getComputedStyle(hostButton).getPropertyValue('--ki-button-sm-height').trim()) {
      throw new Error('The guide did not load the button token sheet');
    }
  `;
  const verifyUpgrade = `
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const nativeButton = hostButton.shadowRoot?.querySelector('button');
    const expectedHeight = parseFloat(getComputedStyle(document.documentElement).fontSize) * 2.75;
    if (!customElements.get('ki-link') || !nativeButton ||
        Math.abs(nativeButton.getBoundingClientRect().height - expectedHeight) > 0.1) {
      throw new Error('Expected upgraded tags and a button painted at the theme’s 2.75rem height');
    }
  `;
  return [styles, verifyFallback, registration, verifyUpgrade].join('\n');
}

it.each(examples)(
  'S1 S2 S3: $name',
  async ({ name, html, setup, setupBlocks, file, block }) => {
    const location = { file, block };
    // Only the guide's opening example has the split-sheet setup this verifies.
    // The compiled-theme snippet gets the standard audit here and its real
    // stylesheet in scripts/tests/consumer-theme.browser.spec.mjs.
    const issues =
      file.endsWith('/guides/your-theme.mdx') && block === 1
        ? await commands.auditDocExample(
            html,
            verifiedThemeSetup(setupBlocks),
            undefined,
            location,
            'standalone',
          )
        : await commands.auditDocExample(html, setup, undefined, location);
    expect(issues, name).toEqual([]);
  },
  20_000,
);

it('S1 S2 S3: reports each kind of defect in a single HTML block', async () => {
  const issues = await commands.auditDocExample(`
    <ki-prompt-input label="Prompt" typo="unknown">
      <ki-button slot="actions" type="button">Action</ki-button>
    </ki-prompt-input>
    <button type="button"></button>
    <script>console.error('example console');</script>
    <script type="module">throw new Error('example module');</script>
  `);
  expect(issues).toEqual(
    expect.arrayContaining([
      expect.stringContaining('Console error: example console'),
      expect.stringContaining('Page error: example module'),
      expect.stringContaining('undeclared attribute "typo"'),
      expect.stringContaining('undeclared slot "actions"'),
      expect.stringContaining('axe button-name'),
    ]),
  );
}, 20_000);
