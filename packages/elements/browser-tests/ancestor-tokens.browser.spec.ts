import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, beforeAll, expect, it } from 'vitest';

import { defineAllComponents } from './all-components';
import { deepElements } from './modes';
import { whenRendered } from './rendered';
import { fixtureFor } from './visual/galleries';

const families = [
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

const styles = document.createElement('style');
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

beforeAll(() => {
  defineAllComponents();
  styles.textContent = `${tokensCss}\n${material3Css}`;
  document.head.append(styles);
});
afterAll(() => {
  styles.remove();
});

it.each(families)('inherits the published style inputs read by %s', async (family) => {
  const gallery = fixtureFor(family).gallery;
  const scope = document.createElement('section');
  scope.setAttribute('data-ki-theme', 'onmars');
  scope.innerHTML = gallery.html;
  document.body.append(scope);
  try {
    await whenRendered(scope);
    await gallery.prepare?.(scope);
    await whenRendered(scope);
    const elements = deepElements(scope);
    const host = elements.find((element) => element.localName === family);
    const shadow = host?.shadowRoot;
    const ancestor = host?.parentElement ?? scope;
    if (!shadow) throw new Error(`Missing ${family} shadow fixture`);
    const ownStyles = stylesOf(shadow);
    const authoredReads = readsOf(ownStyles);
    const tokenKeys = [...authoredReads.keys()].filter((name) => publicProperties.has(name));
    const scopedOverrides = ownStyles.filter(({ property }) => tokenKeys.includes(property));
    // These are mandatory forced-colors paint for the platform focus indicator.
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
    const reads = readsOf([...seen].flatMap(stylesOf));
    const probe = document.createElement('span');
    shadow.append(probe);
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

const color = 'rgb(39, 113, 207)';
const affectedPaint = [
  ['ki-button-group', '[toolbar]', 'group', 'bg', 'background-color', color],
  ['ki-button-group', '[toolbar]', 'group', 'border-color', 'border-block-start-color', color],
  ['ki-button-group', '[toolbar]', 'group', 'radius', 'border-start-start-radius', '21px'],
  ['ki-combobox', '', 'field', 'field-bg', 'background-color', color],
  ['ki-date-picker', '', 'field', 'field-bg', 'background-color', color],
  ['ki-date-picker', '', 'popup', 'radius', 'border-start-start-radius', '21px'],
  ['ki-file-upload', '', 'drop-zone', 'bg', 'background-color', color],
  ['ki-file-upload', '', 'drop-zone', 'border', 'border-block-start-color', color],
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
