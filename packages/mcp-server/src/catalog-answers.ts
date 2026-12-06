/**
 * Catalog answers (spec 038 FR-002, FR-003, FR-004, S1-S4): everything comes
 * from the generated artifacts — membership and contracts from
 * `@kimen/catalog`'s generated `catalogData`, theming hooks from the
 * committed component manifest (embedded at build time), guidance and
 * schema from the emitter's derivations. No component is named here.
 */
import { type Catalog, type CatalogEntry, chartPropSchema } from '@kimen/catalog';
import { catalogPrompt, formatCatalogMarkdown } from '@kimen/emitter';
import { type HostOptions, uiSpecJsonSchema } from '@kimen/emitter/compact';

import {
  COMPONENT_THEMING,
  TOKEN_HOOKS,
  type ThemingHook,
  type TokenHook,
} from './generated/manifest.js';

/** One catalog component in the list: its tag and usage guidance. */
interface ComponentSummary {
  readonly tag: string;
  readonly description: string;
  readonly whenToUse: string;
  readonly whenNotToUse: string;
}

export interface CatalogListing {
  readonly catalogSchemaVersion: string;
  readonly elementsVersion?: string;
  readonly components: readonly ComponentSummary[];
}

/** One component's whole published contract plus its theming hooks. */
export interface ComponentDescription extends ComponentSummary {
  readonly props: CatalogEntry['props'];
  readonly structuredProps?: Readonly<Record<string, ReturnType<typeof chartPropSchema>>>;
  readonly slots: CatalogEntry['slots'];
  readonly events: CatalogEntry['events'];
  readonly actionDetails?: NonNullable<CatalogEntry['actionDetails']>;
  readonly tokens: readonly TokenHook[];
  readonly parts: readonly ThemingHook[];
}

export function listComponents(catalog: Catalog): CatalogListing {
  return {
    catalogSchemaVersion: catalog.catalogSchemaVersion,
    ...(catalog.elementsVersion === undefined ? {} : { elementsVersion: catalog.elementsVersion }),
    components: Object.keys(catalog.components)
      .sort()
      .map((tag) => {
        const entry = catalog.components[tag];
        if (!entry) throw new TypeError(`Missing catalog entry ${tag}`);
        return {
          description: entry.description,
          tag,
          whenNotToUse: entry.whenNotToUse,
          whenToUse: entry.whenToUse,
        };
      }),
  };
}

export function listingText(listing: CatalogListing): string {
  const version =
    listing.elementsVersion === undefined ? '' : ` (elements ${listing.elementsVersion})`;
  return [
    `Kimen catalog ${listing.catalogSchemaVersion}${version}: ${String(listing.components.length)} components. Describe one with kimen_describe_component before writing a spec node for it.`,
    '',
    ...listing.components.map((component) => `- ${component.tag}: ${component.description}`),
  ].join('\n');
}

/** The entry for `tag`, by own key only: `__proto__` or `constructor` are not components. */
export function describeComponent(
  { components }: Catalog,
  tag: string,
  web: boolean,
): ComponentDescription | undefined {
  const entry = Object.hasOwn(components, tag) ? components[tag] : undefined;
  if (entry === undefined) {
    return undefined;
  }
  const theming = web && Object.hasOwn(COMPONENT_THEMING, tag) ? COMPONENT_THEMING[tag] : undefined;
  const structured = Object.entries(entry.props).flatMap(([name, prop]) =>
    prop.structured ? [[name, chartPropSchema(prop.structured)] as const] : [],
  );
  return {
    description: entry.description,
    events: entry.events,
    ...(entry.actionDetails === undefined ? {} : { actionDetails: entry.actionDetails }),
    parts: theming?.parts ?? [],
    props: entry.props,
    ...(structured.length ? { structuredProps: Object.fromEntries(structured) } : {}),
    slots: entry.slots,
    tag,
    tokens: (theming?.tokens ?? []).map((index) => {
      const token = TOKEN_HOOKS[index];
      if (token === undefined) {
        throw new Error(`kimen-mcp: ${tag} has no token at index ${String(index)}`);
      }
      return token;
    }),
    whenNotToUse: entry.whenNotToUse,
    whenToUse: entry.whenToUse,
  };
}

function hookLines(title: string, hooks: readonly (ThemingHook | TokenHook)[]): string[] {
  if (hooks.length === 0) {
    return [];
  }
  return [
    '',
    `## ${title}`,
    ...hooks.map((hook) => {
      const line = `- \`${hook.name}\` — ${hook.description}`;
      if (!('default' in hook)) return line;
      const base = `\`${hook.default}\``;
      const defaults =
        hook.material3Default === undefined
          ? base
          : `onmars ${base}, material3 \`${hook.material3Default}\``;
      return `${line} Default: ${defaults}.`;
    }),
  ];
}

/** The emitter's authoring block for one component, then its theming hooks. */
export function descriptionText(
  catalog: Catalog,
  description: ComponentDescription,
  stock: boolean,
): string {
  const entry = catalog.components[description.tag];
  if (entry === undefined) throw new TypeError(`Missing catalog entry ${description.tag}`);
  const guide = stock
    ? derived(catalogPrompt(catalog, { components: [description.tag] }), 'component guide')
    : formatCatalogMarkdown({ ...catalog, components: { [description.tag]: entry } });
  return [
    guide,
    ...(description.structuredProps
      ? [
          '',
          '## Structured props',
          ...Object.entries(description.structuredProps).map(
            ([name, schema]) => `- \`${name}\` ${JSON.stringify(schema)}`,
          ),
        ]
      : []),
    ...hookLines(
      'Design tokens (CSS custom properties the host theme may set)',
      description.tokens,
    ),
    ...hookLines('Parts (styling hooks for ::part())', description.parts),
    ...(description.tokens.length === 0
      ? []
      : ['', `[Published component contract](https://kimen.dev/llms/${description.tag}.md)`]),
  ].join('\n');
}

/** The refusal for a tag outside the catalog (S3). */
export function unknownComponentText(tag: string): string {
  return `${JSON.stringify(tag)} is not in the Kimen catalog. Call kimen_list_components to see the components the catalog holds.`;
}

function derived<T>(derivation: { readonly ok: boolean; readonly artifact?: T }, what: string): T {
  if (!derivation.ok || derivation.artifact === undefined) {
    // Unreachable for the built-in catalog (the emitter's own suite proves it);
    // fail at start-up rather than serve a partial catalog.
    throw new Error(`kimen-mcp: the emitter could not derive the ${what}`);
  }
  return derivation.artifact;
}

/** The resources and authoring options for the offer on this connection. */
export function catalogResources(
  catalog: Catalog,
  options: HostOptions,
  stock: boolean,
  format: string,
): { json: string; guide: string; schema: string } {
  return {
    json: JSON.stringify(catalog),
    guide: stock
      ? derived(catalogPrompt(catalog), 'authoring guide')
      : `${format}\n\n${formatCatalogMarkdown(catalog)}`,
    schema: JSON.stringify(derived(uiSpecJsonSchema(catalog, options), 'UI-spec JSON Schema')),
  };
}
