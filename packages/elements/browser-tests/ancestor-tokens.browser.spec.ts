import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import type { KiPromptSuggestDetail } from '../src/components/ki-prompt-input/ki-prompt-input.mentions';
import {
  byPart,
  deepElements,
  findDeep,
  installKimen,
  mount,
  resetRoot,
  THEMES,
  themeDocument,
  uninstallKimen,
  unmountAll,
} from './modes';
import { whenRendered } from './rendered';
import { fixtureFor } from './visual/galleries';

const formFamilies = [
  'button',
  'button-group',
  'copy-button',
  'icon-button',
  'fab',
  'fab-menu',
  'fab-menu-item',
  'link',
  'dialog',
  'drawer',
  'menu',
  'menu-item',
  'popover',
  'tooltip',
  'checkbox',
  'checkbox-group',
  'chip',
  'code-input',
  'color-picker',
  'combobox',
  'date-picker',
  'file-upload',
  'input',
  'number-input',
  'radio',
  'radio-group',
  'rating',
  'search',
  'segment',
  'segmented-control',
  'select',
  'slider',
  'switch',
  'textarea',
  'time-input',
  'time-slot-picker',
].map((family) => `ki-${family}` as const);

const families = [
  ...new Set([
    ...formFamilies,
    'ki-accordion',
    'ki-ai-label',
    'ki-alert',
    'ki-artifact',
    'ki-audio',
    'ki-board-column',
    'ki-breadcrumb',
    'ki-button',
    'ki-button-group',
    'ki-calendar',
    'ki-card',
    'ki-carousel',
    'ki-chart',
    'ki-checkbox',
    'ki-chip',
    'ki-code-block',
    'ki-code-input',
    'ki-color-picker',
    'ki-combobox',
    'ki-command-palette',
    'ki-confirmation',
    'ki-context-meter',
    'ki-conversation-list',
    'ki-data-table',
    'ki-date-picker',
    'ki-details',
    'ki-dialog',
    'ki-diff',
    'ki-drawer',
    'ki-empty-state',
    'ki-fab',
    'ki-fab-menu-item',
    'ki-file-upload',
    'ki-filter-bar',
    'ki-json-viewer',
    'ki-kbd',
    'ki-link',
    'ki-list',
    'ki-list-item',
    'ki-markdown',
    'ki-menu-item',
    'ki-message',
    'ki-mobile-nav',
    'ki-mobile-nav-item',
    'ki-note',
    'ki-notification-center',
    'ki-number-input',
    'ki-page-header',
    'ki-pagination',
    'ki-plan',
    'ki-plan-step',
    'ki-prompt-input',
    'ki-radio',
    'ki-rating',
    'ki-reasoning',
    'ki-scroller',
    'ki-search',
    'ki-segment',
    'ki-sidebar',
    'ki-slider',
    'ki-sources',
    'ki-spinner',
    'ki-stepper',
    'ki-suggestion',
    'ki-table',
    'ki-terminal',
    'ki-test-results',
    'ki-textarea',
    'ki-time-input',
    'ki-timeline-item',
    'ki-toast',
    'ki-tool-call',
    'ki-top-nav',
    'ki-tour',
    'ki-transcript',
    'ki-tree',
    'ki-tree-item',
    'ki-video',
    'ki-workflow',
    'ki-writing-assistant',
  ] as const),
];
const publicProperties = new Set(
  [...tokensCss.matchAll(/(--ki-[\w-]+):[^;]+;(?!\s*\/\* deprecated)/gu)].map(([, name]) => name),
);
const variables = (value: string): string[] =>
  [...value.matchAll(/var\(\s*(--[\w-]+)/gu)]
    .map(([, name]) => name)
    .filter((name) => name !== undefined);

interface Declaration {
  property: string;
  value: string;
}

function styleDeclarations(style: CSSStyleDeclaration): Declaration[] {
  // CSSOM expands shorthands in the property list and omits unresolved var()
  // values from their longhands. Its serialization retains the authored shorthand.
  return [...style.cssText.matchAll(/(?:^|;)\s*([\w-]+):\s*([^;]+)/gu)].map(
    ([, property = '', value = '']) => ({
      property,
      value: value.replace(/\s*!important$/u, ''),
    }),
  );
}

function declarations(rules: CSSRuleList): Declaration[] {
  return [...rules].flatMap((rule) => {
    if (rule instanceof CSSGroupingRule) return declarations(rule.cssRules);
    if (!(rule instanceof CSSStyleRule || rule instanceof CSSKeyframeRule)) return [];
    return styleDeclarations(rule.style);
  });
}

function stylesOf(shadow: ShadowRoot): Declaration[] {
  return [
    ...[...shadow.adoptedStyleSheets, ...shadow.styleSheets].flatMap((sheet) =>
      declarations(sheet.cssRules),
    ),
    ...[...shadow.querySelectorAll<HTMLElement | SVGElement>('[style]')].flatMap((element) =>
      styleDeclarations(element.style),
    ),
  ];
}

function readsOf(available: Declaration[]): Map<string, Declaration[]> {
  const reads = new Map<string, Declaration[]>();
  for (const declaration of available) {
    for (const key of variables(declaration.value)) {
      const uses = reads.get(key) ?? [];
      uses.push(declaration);
      reads.set(key, uses);
    }
  }
  return reads;
}

/** Follow CSS custom-property aliases until the token reaches a paint or layout declaration. */
function* paintPaths(token: string, reads: Map<string, Declaration[]>): Generator<Declaration[]> {
  const pending = [[{ property: token, value: '' }]];
  const visited = new Set([token]);
  for (const path of pending) {
    const key = path.at(-1)?.property;
    for (const declaration of reads.get(key ?? '') ?? []) {
      const next = [...path, declaration];
      if (!declaration.property.startsWith('--')) yield next.slice(1);
      else if (!visited.has(declaration.property)) {
        visited.add(declaration.property);
        pending.push(next);
      }
    }
  }
}

function choices(value: string): string[] {
  const numbers = value.replace(/-?\d+(?:\.\d+)?(px|rem|em|deg|ms|s|%)\b/gu, '71$1');
  return [
    numbers,
    'rgb(39, 113, 207)',
    '71px',
    '3px',
    '0.37',
    '710',
    '73ms',
    'cubic-bezier(0.1, 0.3, 0.5, 0.7)',
    'rgb(39, 113, 207) 3px 4px 5px',
    'blur(3px)',
    'linear-gradient(blue, yellow)',
    'dotted',
    'calc(71px + 3px)',
    'Georgia',
    'end',
    'normal',
    'hidden',
  ];
}

/**
 * Project authored declarations onto an inert element in the live component's shadow.
 * This also exercises branches requiring pseudo states or media settings outside a gallery.
 * The declaration, its alias path, and the token list all come from the built styles.
 */
function inheritedPaint(
  scope: HTMLElement,
  probe: HTMLElement,
  token: string,
  path: Declaration[],
  resolveExpression = false,
): { expected: string; actual: string; property: string } | undefined {
  const paint = path.at(-1);
  if (!paint) return undefined;
  probe.style.cssText =
    'all:initial;position:fixed;display:block;border-style:solid;transition:none;animation:none;';
  const property = resolveExpression ? '--_token-paint-probe' : paint.property;
  const current = () => getComputedStyle(probe).getPropertyValue(property);
  const fallback = current();
  for (const alias of path.slice(0, -1)) probe.style.setProperty(alias.property, alias.value);
  probe.style.setProperty(property, paint.value);
  const baseline = current();
  const samples = choices(getComputedStyle(probe).getPropertyValue(token));
  for (const value of samples) {
    probe.style.setProperty(token, value);
    const expected = current();
    probe.style.removeProperty(token);
    if (expected === baseline || expected === fallback || expected === '') continue;
    const previous = scope.style.getPropertyValue(token);
    const priority = scope.style.getPropertyPriority(token);
    scope.style.setProperty(token, value);
    const actual = current();
    scope.style.setProperty(token, previous, priority);
    return { expected, actual, property: paint.property };
  }
  return undefined;
}

beforeAll(installKimen);
afterEach(() => {
  unmountAll();
  resetRoot();
});
afterAll(uninstallKimen);

it.each(families)('inherits the published style inputs read by %s', async (family) => {
  const gallery = fixtureFor(family).gallery;
  const scope = document.createElement('section');
  scope.setAttribute('data-ki-theme', 'onmars');
  const content = document.createElement('div');
  content.innerHTML = gallery.html;
  scope.append(content);
  document.body.append(scope);
  try {
    await whenRendered(scope);
    await gallery.prepare?.(scope);
    await whenRendered(scope);
    const elements = deepElements(scope);
    const host = elements.find((element) => element.localName === family);
    if (!host) throw new Error(`Missing ${family} fixture`);
    const shadow = host.shadowRoot;
    const ancestor = host.parentElement ?? content;
    const ownStyles = shadow
      ? stylesOf(shadow)
      : document.adoptedStyleSheets
          .filter((sheet) => sheet.cssRules[0]?.cssText.includes(family))
          .flatMap((sheet) => declarations(sheet.cssRules));
    expect(ownStyles.length, `Missing ${family} styles`).toBeGreaterThan(0);
    const authoredReads = readsOf(ownStyles);
    const tokenKeys = [...authoredReads.keys()].filter((name) => publicProperties.has(name));
    const scopedOverrides = ownStyles.filter(({ property }) => tokenKeys.includes(property));
    // These are mandatory forced-colors paint for the platform focus indicator.
    if (formFamilies.some((tag) => tag === family))
      expect(
        scopedOverrides
          .filter(
            ({ property, value }) =>
              !(
                (property === '--ki-button-focus-ring-color' && value === 'Highlight') ||
                (property === '--ki-button-focus-ring-shadow' &&
                  value === 'var(--ki-elevation-none)') ||
                property === '--ki-effect-component-backdrop-filter'
              ),
          )
          .map(({ property }) => property),
      ).toEqual([]);
    const seen = new Set(elements.flatMap((element) => element.shadowRoot ?? []));
    const reads = readsOf([...ownStyles, ...[...seen].flatMap(stylesOf)]);
    const probe = document.createElement('span');
    (shadow ?? host).append(probe);
    const ignored: string[] = [];
    for (const token of tokenKeys) {
      let witness: ReturnType<typeof inheritedPaint>;
      const paths = [...paintPaths(token, reads)];
      for (const path of paths) {
        witness = inheritedPaint(ancestor, probe, token, path);
        if (witness) break;
      }
      if (!witness) {
        // A state may clamp the computed property or have no box. Verify the
        // same cascade through its authored expression. JS-only and dormant
        // inputs have no final CSS declaration, so compare on the shadow probe.
        for (const path of paths) {
          witness = inheritedPaint(ancestor, probe, token, path, true);
          if (witness) break;
        }
        witness ??= inheritedPaint(
          ancestor,
          probe,
          token,
          [{ property: token, value: `var(${token})` }],
          true,
        );
      }
      if (!witness || witness.expected !== witness.actual)
        ignored.push(`${token} ${JSON.stringify(witness ?? 'missing override witness')}`);
    }
    expect(ignored).toEqual([]);
  } finally {
    scope.remove();
  }
});

const formColor = 'rgb(39, 113, 207)';
const affectedPaint = [
  ['ki-button-group', '[toolbar]', 'group', 'bg', 'background-color', formColor],
  ['ki-button-group', '[toolbar]', 'group', 'border-color', 'border-block-start-color', formColor],
  ['ki-button-group', '[toolbar]', 'group', 'radius', 'border-start-start-radius', '21px'],
  ['ki-combobox', '', 'field', 'field-bg', 'background-color', formColor],
  ['ki-date-picker', '', 'field', 'field-bg', 'background-color', formColor],
  ['ki-date-picker', '', 'popup', 'radius', 'border-start-start-radius', '21px'],
  ['ki-file-upload', '', 'drop-zone', 'bg', 'background-color', formColor],
  ['ki-file-upload', '', 'drop-zone', 'border', 'border-block-start-color', formColor],
  ['ki-file-upload', '', 'drop-zone', 'radius', 'border-start-start-radius', '21px'],
  ['ki-icon-button', '[size="sm"][loading]', 'spinner', 'sm-spinner-size', 'inline-size', '21px'],
] as const;

it.each(affectedPaint)(
  '%s %s paints its %s part from the ancestor %s',
  async (tag, variant, part, suffix, property, value) => {
    const gallery = fixtureFor(tag).gallery;
    const scope = document.createElement('section');
    scope.innerHTML = gallery.html;
    if (tag === 'ki-icon-button')
      scope.innerHTML = '<ki-icon-button size="sm" loading label="Refresh"></ki-icon-button>';
    document.body.append(scope);
    const ancestors = [document.documentElement, scope];
    const token = `--${tag}-${suffix}`;
    try {
      await whenRendered(scope);
      await gallery.prepare?.(scope);
      await whenRendered(scope);
      const host = scope.querySelector(`${tag}${variant}`);
      const target = host?.shadowRoot?.querySelector(`[part~="${part}"]`);
      if (!target) throw new Error(`Missing ${tag} ${part} in the gallery`);
      scope.setAttribute('data-ki-theme', 'onmars');
      scope.style.setProperty(token, value);
      await expect.poll(() => getComputedStyle(target).getPropertyValue(property)).toBe(value);
      scope.removeAttribute('data-ki-theme');
      scope.style.removeProperty(token);
      document.documentElement.style.setProperty(token, value);
      await expect.poll(() => getComputedStyle(target).getPropertyValue(property)).toBe(value);
    } finally {
      for (const ancestor of ancestors) ancestor.style.removeProperty(token);
      scope.remove();
    }
  },
);

it('keeps the existing Material 3 toolbar corner under the same published key', async () => {
  const scope = document.createElement('section');
  scope.innerHTML =
    '<ki-button-group toolbar label="Formatting"><ki-button>Bold</ki-button></ki-button-group>';
  scope.setAttribute('data-ki-theme', 'material3');
  document.body.append(scope);
  try {
    await whenRendered(scope);
    const group = scope
      .querySelector('ki-button-group')
      ?.shadowRoot?.querySelector('[part="group"]');
    if (!group) throw new Error('Missing Material 3 toolbar');
    expect(getComputedStyle(group).borderStartStartRadius).toBe('8px');
    scope.style.setProperty('--ki-button-group-radius', '21px');
    expect(getComputedStyle(group).borderStartStartRadius).toBe('21px');
  } finally {
    scope.remove();
  }
});

const COLOR = 'rgb(35, 91, 123)';
const SHADOW = `${COLOR} 1px 2px 3px 4px`;

function expectPaint(
  ancestor: HTMLElement,
  part: Element,
  token: string,
  property: string,
  value: string,
): void {
  expect(getComputedStyle(part).getPropertyValue(property), token).not.toBe(value);
  ancestor.style.setProperty(`--ki-${token}`, value);
  expect(getComputedStyle(part).getPropertyValue(property), token).toBe(value);
  ancestor.style.removeProperty(`--ki-${token}`);
}

describe.each(THEMES)('published navigation tokens in %s', (theme) => {
  it('passes the breadcrumb radius from an ancestor to both overflow controls', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(`
      <ki-breadcrumb max-items="4">
        <ki-breadcrumb-item href="#one">One</ki-breadcrumb-item>
        <ki-breadcrumb-item href="#two">Two</ki-breadcrumb-item>
        <ki-breadcrumb-item href="#three">Three</ki-breadcrumb-item>
        <ki-breadcrumb-item href="#four">Four</ki-breadcrumb-item>
        <ki-breadcrumb-item>Five</ki-breadcrumb-item>
      </ki-breadcrumb>
    `);
    const overflow = page.getByRole('button', { name: /more levels/ });
    await expect.element(overflow).toBeVisible();
    const trigger = overflow.element() as HTMLButtonElement;
    trigger.click();
    await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
    const parts = [
      trigger,
      findDeep(fixture, byPart('menu-item')),
      findDeep(fixture, byPart('link')),
    ];
    const radii = () => parts.map((part) => getComputedStyle(part).borderTopLeftRadius);
    fixture.style.setProperty('--ki-breadcrumb-radius', '11px');
    const before = radii().map(Number.parseFloat);
    fixture.style.setProperty('--ki-breadcrumb-radius', '23px');
    expect(radii().map(Number.parseFloat)).toEqual(before.map((value) => value + 12));

    const menu = findDeep(fixture, byPart('menu'));
    expectPaint(fixture, menu, 'breadcrumb-menu-bg', 'background-color', COLOR);
    expectPaint(fixture, menu, 'breadcrumb-menu-radius', 'border-start-start-radius', '13px');
    expectPaint(fixture, menu, 'breadcrumb-menu-shadow', 'box-shadow', SHADOW);
  });

  it('passes a card hover shadow to its elevated primary-action surface', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-card interactive variant="elevated"><h3 slot="header">Read</h3></ki-card>',
    );
    const surface = findDeep(fixture, byPart('card'));
    fixture.style.setProperty('--ki-card-hover-shadow', SHADOW);
    await userEvent.hover(surface);
    expect(getComputedStyle(surface).boxShadow).toContain(SHADOW);
  });

  it('passes the list-item radius from an ancestor to the notification action', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount('<ki-notification-center></ki-notification-center>');
    const center = fixture.querySelector('ki-notification-center');
    if (!center) throw new Error('Missing notification center');
    center.items = [{ id: 'release', title: 'Release notes', read: false }];
    center.open = true;
    const action = () => findDeep(center, (element) => element.classList.contains('row-action'));
    await expect.element(page.getByRole('button', { name: /Release notes/u })).toBeVisible();
    fixture.style.setProperty('--ki-list-item-interactive-radius', '11px');
    const before = Number.parseFloat(getComputedStyle(action()).borderTopLeftRadius);
    fixture.style.setProperty('--ki-list-item-interactive-radius', '23px');
    expect(Number.parseFloat(getComputedStyle(action()).borderTopLeftRadius)).toBe(before + 12);
    const panel = findDeep(center, byPart('panel'));
    expectPaint(fixture, panel, 'notification-center-panel-bg', 'background-color', COLOR);
    expectPaint(fixture, panel, 'notification-center-panel-fg', 'color', COLOR);
    expectPaint(fixture, panel, 'notification-center-panel-width', 'inline-size', '255px');
  });
  const surfaces = [
    ['details', '<ki-details summary="Title" open>Body</ki-details>', '.panel'],
    ['list', '<ki-list><ki-list-item>Row</ki-list-item></ki-list>', '[part="list"]'],
    ['sidebar', '<ki-sidebar></ki-sidebar>', '[part="nav"]'],
    ['top-nav', '<ki-top-nav></ki-top-nav>', '[part="bar"]'],
    [
      'app-bar',
      '<ki-top-nav variant="app-bar" screen-title="Release"></ki-top-nav>',
      '[part="bar"]',
    ],
    ['tree', '<ki-tree><ki-tree-item>Row</ki-tree-item></ki-tree>', '[part="base"]'],
  ] as const;

  it.each(surfaces)(
    'passes the %s surface token from an ancestor',
    async (family, html, selector) => {
      themeDocument(theme, 'light');
      const fixture = await mount(html);
      const surface = findDeep(fixture, (element) => element.matches(selector));
      expectPaint(fixture, surface, `${family}-bg`, 'background-color', COLOR);
      if (family === 'details' || family === 'list' || family === 'sidebar' || family === 'tree') {
        expectPaint(fixture, surface, `${family}-radius`, 'border-start-start-radius', '13px');
      }
    },
  );

  it('passes disclosure tokens to the details body and summary', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount('<ki-details summary="Title" open>Body</ki-details>');
    const body = findDeep(fixture, (element) => element.classList.contains('body'));
    const summary = findDeep(fixture, (element) => element.classList.contains('summary'));
    expectPaint(fixture, body, 'details-body-bg', 'background-color', COLOR);
    expectPaint(fixture, summary, 'details-summary-padding-block', 'padding-block-start', '11px');
    await userEvent.hover(summary);
    expectPaint(fixture, summary, 'details-summary-hover-bg', 'background-color', COLOR);
  });

  it('passes the mobile bar and destination tokens to their painted parts', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-mobile-nav variant="floating"><ki-mobile-nav-item href="#home" icon-name="house">Home</ki-mobile-nav-item></ki-mobile-nav>',
    );
    const link = findDeep(fixture, byPart('link'));
    const indicator = findDeep(fixture, byPart('indicator'));
    const label = findDeep(fixture, byPart('label'));
    const bar = findDeep(fixture, byPart('bar'));

    fixture.style.setProperty('--ki-mobile-nav-height', '70px');
    const prior = Number.parseFloat(getComputedStyle(bar).minBlockSize);
    fixture.style.setProperty('--ki-mobile-nav-height', '92px');
    expect(Number.parseFloat(getComputedStyle(bar).minBlockSize)).toBe(prior + 22);
    expectPaint(fixture, link, 'mobile-nav-item-radius', 'border-start-start-radius', '13px');
    expectPaint(fixture, link, 'mobile-nav-item-target-min', 'min-block-size', '61px');
    expectPaint(fixture, label, 'mobile-nav-item-font-size', 'font-size', '19px');
    expectPaint(fixture, indicator, 'mobile-nav-item-icon-size', 'font-size', '27px');
    fixture.style.setProperty('--ki-mobile-nav-item-gap', '19px');
    expect(getComputedStyle(link).gap).toBe('19px');
    fixture.style.setProperty('--ki-mobile-nav-item-margin-inline', '18px');
    expect(getComputedStyle(bar).gridAutoColumns).toContain('minmax(');
    const minimum = getComputedStyle(bar).gridAutoColumns;
    fixture.style.setProperty('--ki-mobile-nav-item-margin-inline', '25px');
    expect(getComputedStyle(bar).gridAutoColumns).not.toBe(minimum);
    expect(getComputedStyle(link).marginInlineStart).toBe('25px');
    expect(Number.parseFloat(getComputedStyle(link).paddingBlockStart)).toBeGreaterThan(15);
  });

  it.runIf(theme === 'onmars')(
    'passes standalone Details geometry and paint from Button tokens',
    async () => {
      themeDocument(theme, 'light');
      const fixture = await mount('<ki-details summary="Title">Body</ki-details>');
      const summary = findDeep(fixture, (element) => element.classList.contains('summary'));
      expectPaint(fixture, summary, 'button-secondary-neutral-rest-bg', 'background-color', COLOR);
      expectPaint(fixture, summary, 'button-sm-radius', 'border-start-start-radius', '13px');
      expectPaint(fixture, summary, 'button-sm-height', 'min-block-size', '47px');
    },
  );

  it('passes selected and unselected tab hover tokens through the wrapper', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-tabs><ki-tab id="chosen" selected>Chosen</ki-tab><ki-tab id="other">Other</ki-tab></ki-tabs>',
    );
    for (const [id, state] of [
      ['chosen', 'selected'],
      ['other', 'unselected'],
    ] as const) {
      const host = findDeep(fixture, (element) => element.id === id);
      await userEvent.hover(host);
      expectPaint(fixture, host, `tab-${state}-hover-bg`, 'background-color', COLOR);
    }
  });

  it('passes pagination arrow foreground and hover tokens to the real IconButton', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-pagination style="inline-size:560px" page="3" pages="7"></ki-pagination>',
    );
    const next = findDeep(fixture, (element) => element.matches('.wide [part="next"]'));
    const button = findDeep(next, byPart('button'));
    expectPaint(fixture, button, 'pagination-arrow-fg', 'color', COLOR);
    await userEvent.hover(button);
    expectPaint(fixture, button, 'pagination-arrow-hover-fg', 'color', COLOR);
    expectPaint(fixture, button, 'pagination-arrow-hover-bg', 'background-color', COLOR);
  });

  it('passes the scroller offset and shadow tokens to the focused viewport', async () => {
    themeDocument(theme, 'light');
    const fixture = await mount(
      '<ki-scroller label="Records" style="block-size:60px"><div style="block-size:240px">Records</div></ki-scroller>',
    );
    const viewport = findDeep(fixture, byPart('viewport'));
    await userEvent.tab();
    await expect.poll(() => viewport.matches(':focus-visible')).toBe(true);
    expectPaint(fixture, viewport, 'scroller-focus-ring-offset', 'outline-offset', '7px');
    expectPaint(fixture, viewport, 'scroller-focus-ring-shadow', 'box-shadow', SHADOW);
  });
});

it('uses the nearest built-in theme for paint inside shadow roots', async () => {
  themeDocument('onmars', 'light');
  const fixture = await mount(`
    <ki-list id="onmars"><ki-list-item>Row</ki-list-item></ki-list>
    <section data-ki-theme="material3">
      <ki-list id="material"><ki-list-item>Row</ki-list-item></ki-list>
      <section data-ki-theme="onmars">
        <ki-list id="nested"><ki-list-item>Row</ki-list-item></ki-list>
      </section>
    </section>
  `);
  const border = (id: string) => {
    const host = findDeep(fixture, (element) => element.id === id);
    return getComputedStyle(findDeep(host, byPart('list'))).borderBlockStartWidth;
  };
  expect(border('onmars')).toBe('1px');
  expect(border('material')).toBe('0px');
  expect(border('nested')).toBe('1px');
});

const themeRoot = document.createElement('section');
const ancestor = document.createElement('div');

beforeAll(() => {
  themeRoot.append(ancestor);
  document.body.append(themeRoot);
});

afterEach(() => {
  ancestor.replaceChildren();
  ancestor.removeAttribute('style');
  ancestor.removeAttribute('data-ki-theme');
});

afterAll(() => {
  themeRoot.remove();
});

const color = ['rgb(21, 86, 137)', 'rgb(21, 86, 137)'] as const;
const radius = ['23px', '23px'] as const;
const inset = ['29px', '29px'] as const;
const shadow = ['rgb(21, 86, 137) 2px 3px 4px 5px', 'rgb(21, 86, 137) 2px 3px 4px 5px'] as const;

const witnesses = [
  ['ki-ai-label', 'ai-label-bg', '[part="label"]', 'background-color', color],
  ['ki-artifact', 'artifact-bg', '[part="frame"]', 'background-color', color],
  ['ki-artifact', 'code-bg', '.tile', 'background-color', color],
  ['ki-date-picker', 'layout-spacing-lg', '[part="field"]', 'padding-inline-start', inset],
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

const fixtures: Partial<Record<(typeof witnesses)[number][0], string>> = {
  'ki-plan': '<ki-plan heading="Report"><ki-plan-step>Check totals</ki-plan-step></ki-plan>',
  'ki-reasoning': '<ki-reasoning status="done" open><p>Check totals</p></ki-reasoning>',
  'ki-table':
    '<ki-table><table><thead><tr><th data-sort="name"><button>Name</button></th></tr></thead><tbody><tr><td>Report</td></tr></tbody></table></ki-table>',
  'ki-tool-call':
    '<ki-tool-call name="run_tests" status="done" open><ki-code-block slot="output" copyable="false">Result</ki-code-block></ki-tool-call>',
};

it.each(THEMES.flatMap((theme) => witnesses.map((witness) => [theme, ...witness] as const)))(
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

it.each(THEMES)('%s keeps attachment hover tokens inherited from the app', async (theme) => {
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

it.each(THEMES)('%s keeps selected mention colours inherited from the app', async (theme) => {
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

it.each(THEMES)(
  '%s keeps published active Combobox paint on a selected active row',
  async (theme) => {
    themeDocument(theme, 'light');
    const scope = await mount(`
    <ki-combobox label="Person" multiple value='["ana"]'>
      <ki-option value="ana">Ana</ki-option>
      <ki-option value="bea">Bea</ki-option>
    </ki-combobox>
  `);
    const input = page.elementLocator(scope).getByRole('combobox');
    await userEvent.click(input);
    const selected = page.elementLocator(scope).getByRole('option', { name: 'Ana' });
    await expect.element(selected).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowDown}');
    const row = selected.element();
    await expect.poll(() => row.hasAttribute('data-active')).toBe(true);
    expectPaint(scope, row, 'combobox-option-active-bg', 'background-color', COLOR);
    expectPaint(scope, row, 'combobox-option-active-fg', 'color', COLOR);
  },
);

it.each(THEMES)('%s keeps published neutral paint on an unhighlighted ranking', async (theme) => {
  themeDocument(theme, 'light');
  const gallery = fixtureFor('ki-chart').gallery;
  const scope = await mount(gallery.html);
  await gallery.prepare?.(scope);
  const ranking = scope.querySelector<HTMLKiChartElement>('ki-chart[data-example="bar-list"]');
  if (!ranking) throw new Error('Missing ranking fixture');
  ranking.setAttribute('highlight', ranking.highlight ?? 'Search');
  ranking.removeAttribute('highlight');
  await expect.poll(() => ranking.shadowRoot?.querySelectorAll('.ranked-fill').length).toBe(3);
  await expect.poll(() => ranking.shadowRoot?.querySelector('.has-highlight')).toBeNull();
  const fills = ranking.shadowRoot?.querySelectorAll('.ranked-fill') ?? [];
  scope.style.setProperty('--ki-chart-neutral', COLOR);
  for (const fill of fills) expect(getComputedStyle(fill).backgroundColor).toBe(COLOR);
});

it('uses the inherited target minimum as the floor of a compact Button', async () => {
  themeDocument('onmars', 'light');
  const scope = await mount('<ki-button>Save</ki-button>');
  scope.style.setProperty('--ki-density-control-offset', '-8px');
  expectPaint(
    scope,
    findDeep(scope, byPart('button')),
    'density-target-min',
    'min-block-size',
    '37px',
  );
});

it('matches the onmars rest paint of a small keycap and a menu shortcut', async () => {
  themeDocument('onmars', 'light');
  const scope = await mount(
    '<ki-kbd keys="Esc" size="sm"></ki-kbd><ki-menu-item shortcut="Esc">Close</ki-menu-item>',
  );
  const keycap = getComputedStyle(findDeep(scope, byPart('key')));
  const menuItem = scope.querySelector('ki-menu-item');
  if (!menuItem) throw new Error('Missing menu shortcut fixture');
  const shortcut = getComputedStyle(findDeep(menuItem, byPart('shortcut')));
  for (const property of [
    'background-color',
    'font-size',
    'font-weight',
    'border-start-start-radius',
  ]) {
    expect(shortcut.getPropertyValue(property), property).toBe(keycap.getPropertyValue(property));
  }
});
