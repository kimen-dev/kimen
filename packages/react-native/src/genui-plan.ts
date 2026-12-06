import { catalogStructure } from '#kimen-shared/catalog-structure';
import { ariaProp, FORBIDDEN_KEYS, validatePlainData } from '#kimen-shared/catalog-validate';
import { getIcon } from '#kimen-shared/icon-registry';
import {
  chipActivationFor,
  chipActivations,
  DEFAULT_ACTIVATION_EVENT,
  declaredEvents,
  dialogActionEvent,
  dialogActivation,
  hasToggleActivation,
  prepareUiSpec,
  PROMPT_INPUT_ACTIVATIONS,
  promptInputActivations,
  toDiagnostic,
} from '#kimen-shared/catalog-prepare';
import { canonicalSlotChildren, nativeSlotMode } from './genui-slots.js';
import type { NativeComponentTag } from './generated/theme-types.js';
import { canonicalGenUiViews } from './genui-registry.js';
import type { GenUiRegistration, GenUiRegistry } from './genui-surface-registry.js';
import { nativeGenUiMap } from './generated/genui-map.js';
import type { Catalog, CatalogEntry, UiSpec, UiSpecNode } from '../../catalog/src/validate.js';
import type { PreflightOptions, RenderDiagnostic } from '../../catalog/src/prepare.js';

type Scalar = boolean | number | string;
type Props = Readonly<Record<string, Scalar>>;
interface NativeEntry {
  readonly themeGroups: readonly NativeComponentTag[];
  readonly props: Readonly<Record<string, string | null>>;
  readonly slots: Readonly<Record<string, string>>;
  readonly events: Readonly<Record<string, string>>;
}

const nativeEntries = nativeGenUiMap as Readonly<Record<string, NativeEntry>>;

function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

export function nativeEntry(tag: string): NativeEntry | undefined {
  return own(nativeEntries, tag);
}

const reservedTargets = new Set([...FORBIDDEN_KEYS, 'key', 'ref', '__self', '__source']);

function isReactView(component: unknown): boolean {
  if (typeof component === 'function') return true;
  if (typeof component !== 'object' || component === null) return false;
  const kind: unknown = Reflect.get(component, '$$typeof');
  return (
    kind === Symbol.for('react.memo') ||
    kind === Symbol.for('react.forward_ref') ||
    kind === Symbol.for('react.lazy')
  );
}

function consumerMappingIssue(
  tag: string,
  entry: CatalogEntry,
  registration: GenUiRegistration,
): string | undefined {
  const { consumer, component, themeGroups } = registration;
  if (consumer?.catalogEntry !== entry || entry.tag !== tag)
    return 'must use the matching entry from the active catalog';
  if (!isReactView(component)) return 'must supply a React component';
  if (
    !Array.isArray(themeGroups) ||
    !themeGroups.every((group: unknown) => typeof group === 'string')
  )
    return 'must declare its required native theme groups';

  const used = new Set<string>();
  for (const kind of ['props', 'slots', 'events'] as const) {
    const targets = consumer[kind];
    const value: unknown = targets;
    if (value === null || typeof value !== 'object' || Array.isArray(value))
      return `requires an explicit ${kind} mapping`;
    for (const [name, target] of Object.entries<unknown>(targets)) {
      const implicitClick =
        kind === 'events' &&
        name === DEFAULT_ACTIVATION_EVENT &&
        declaredEvents(entry).length === 0;
      const guardedAria = kind === 'props' && ariaProp(name) !== undefined;
      if (!Object.hasOwn(entry[kind], name) && !implicitClick && !guardedAria)
        return `maps undeclared ${kind} member "${name}"`;
      if (
        typeof target !== 'string' ||
        target.trim().length === 0 ||
        reservedTargets.has(target) ||
        used.has(target)
      )
        return `requires a distinct native prop for ${kind} member "${name}"`;
      used.add(target);
    }
    for (const name of Object.keys(entry[kind])) {
      if (!Object.hasOwn(targets, name))
        return `is missing a native target for ${kind} member "${name}"`;
    }
  }
  return undefined;
}

/** Checks that a registration can offer this tag with the active catalog. */
export function nativeRegistrationIssue(
  tag: string,
  entry: CatalogEntry,
  registration: GenUiRegistration,
): string | undefined {
  const canonical = nativeEntry(tag);
  if (registration.consumer === undefined) {
    return canonical && isReactView(registration.component)
      ? undefined
      : 'requires a registered native view';
  }
  return canonical || tag.startsWith('ki-') || Object.hasOwn(catalogStructure.components, tag)
    ? 'must use the canonical Kimen mapping'
    : consumerMappingIssue(tag, entry, registration);
}

export const controlledFields: Readonly<Record<string, 'value' | 'checked'>> = {
  'ki-checkbox': 'checked',
  'ki-switch': 'checked',
  'ki-input': 'value',
  'ki-textarea': 'value',
  'ki-number-input': 'value',
  'ki-radio-group': 'value',
};

export function nativeBindings(
  node: UiSpecNode,
  entry: CatalogEntry,
  parent: UiSpecNode | undefined,
): Readonly<Record<string, string>> {
  const { action } = node;
  if (typeof action !== 'string') return action ?? {};
  const authored: Props = node.props ?? {};
  const events = declaredEvents(entry);
  if (hasToggleActivation(entry)) {
    return { [authored['toggle'] === true && !authored['href'] ? 'ki-change' : 'click']: action };
  }
  if (entry.activationEvent === undefined) {
    if (chipActivations(node.component, events)) {
      const type =
        authored['type'] ??
        (parent?.component === 'ki-chip-group' ? parent.props?.['type'] : undefined);
      const event = chipActivationFor(type, authored['removable']);
      return event === undefined ? {} : { [event]: action };
    }
    if (promptInputActivations(node.component, events))
      return Object.fromEntries(PROMPT_INPUT_ACTIVATIONS.map((event) => [event, action]));
    if (dialogActionEvent(node.component, events)) return { [dialogActivation(authored)]: action };
  }
  return { [entry.activationEvent ?? events[0] ?? DEFAULT_ACTIVATION_EVENT]: action };
}

function nativeNodeGuard(catalog: Catalog, registry: GenUiRegistry, icons: ReadonlySet<string>) {
  return (node: UiSpecNode, path: string, parent?: UiSpecNode): RenderDiagnostic[] => {
    const tag = node.component;
    const canonical = nativeEntry(tag);
    const registration = own(registry, tag);
    const consumer = registration?.consumer;
    const native = canonical ?? consumer;
    const entry = own(catalog.components, tag);
    const issues: RenderDiagnostic[] = [];
    function reject(rule: string, suffix: string, value: string) {
      issues.push({
        path: path + suffix,
        rule,
        value,
        message: `${tag} has no native mapping for "${value}"`,
      });
    }
    if (!native || !entry || !registration) {
      reject('unsupported-native-tag', '.component', tag);
      return issues;
    }
    if (consumer !== undefined) {
      const mismatch = nativeRegistrationIssue(tag, entry, registration);
      if (mismatch) {
        return [
          {
            rule: 'incompatible-native-registration',
            path: `${path}.component`,
            value: tag,
            message: `${tag} ${mismatch}`,
          },
        ];
      }
    }
    for (const [name, value] of Object.entries(node.props ?? {})) {
      if (
        !Object.hasOwn(native.props, name) ||
        (canonical && own(entry.props, name)?.format === 'idref')
      ) {
        reject('unsupported-native-prop', `.props.${name}`, name);
      }
      if (
        canonical &&
        name === 'icon' &&
        typeof value === 'string' &&
        (!icons.has(value) || !getIcon(value))
      ) {
        issues.push({
          message: `${tag} requires an icon this surface offers`,
          path: `${path}.props.${name}`,
          rule: 'unavailable-icon',
          value,
        });
      }
    }
    for (const [slot, children] of Object.entries(node.slots ?? {})) {
      if (!Object.hasOwn(native.slots, slot)) {
        reject('unsupported-native-slot', `.slots.${slot}`, slot);
        continue;
      }
      const mode = nativeSlotMode(tag, slot);
      const canonical = canonicalSlotChildren(tag, slot, mode);
      if (!canonical && (mode === undefined || mode === 'view-text')) continue;
      children.forEach((child, index) => {
        if (
          mode !== undefined &&
          mode !== 'view-text' &&
          (typeof child === 'string'
            ? mode !== 'text-only'
            : mode === 'single-element'
              ? index > 0
              : mode === 'text-only' || !mode.includes(child.component))
        ) {
          reject(
            'unsupported-native-slot-content',
            `.slots.${slot}[${String(index)}]`,
            typeof child === 'string' ? child : child.component,
          );
        }
        if (typeof child === 'string' || !canonical?.includes(child.component)) return;
        const registered = own(registry, child.component);
        if (registered && canonicalGenUiViews.get(registered.component) !== child.component) {
          issues.push({
            rule: 'incompatible-native-registration',
            path: `${path}.slots.${slot}[${String(index)}].component`,
            value: child.component,
            message: `${tag} requires the canonical native ${child.component} in this slot`,
          });
        }
      });
    }
    for (const name of Object.keys(nativeBindings(node, entry, parent))) {
      if (!Object.hasOwn(native.events, name)) reject('unsupported-native-event', '.action', name);
    }
    if (node.collect) reject('unsupported-native-collect', '.collect', 'collect');
    return issues;
  };
}

type NodeVisitor = (node: UiSpecNode, path: string, parent?: UiSpecNode) => void;

function visitTree(root: UiSpecNode, path: string, visitor: NodeVisitor): void {
  function visit(node: UiSpecNode, path: string, parent?: UiSpecNode) {
    visitor(node, path, parent);
    for (const [slot, children] of Object.entries(node.slots ?? {})) {
      children.forEach((child, index) => {
        if (typeof child !== 'string')
          visit(child, `${path}.slots.${slot}[${String(index)}]`, node);
      });
    }
  }
  visit(root, path);
}

function guardTree(
  root: UiSpecNode,
  path: string,
  guard: (node: UiSpecNode, path: string, parent?: UiSpecNode) => RenderDiagnostic[],
): RenderDiagnostic[] {
  const diagnostics: RenderDiagnostic[] = [];
  visitTree(root, path, (node, path, parent) => {
    diagnostics.push(...guard(node, path, parent));
  });
  return diagnostics;
}

/** Collect references already resolved by the catalog, and the app views that can expose nativeID. */
export function nativeReferences(
  root: UiSpecNode,
  path: string,
  catalog: Catalog,
  registry: GenUiRegistry,
): { references: Map<string, string>; targets: Set<string> } {
  const references = new Map<string, string>();
  const targets = new Set<string>();
  visitTree(root, path, (node, at) => {
    if (!own(registry, node.component)?.consumer) return;
    if (node.id !== undefined) targets.add(node.id);
    const entry = own(catalog.components, node.component);
    if (!entry) return;
    for (const [name, value] of Object.entries(node.props ?? {})) {
      if (typeof value === 'string' && own(entry.props, name)?.format === 'idref') {
        references.set(value, `${at}.props.${name}`);
      }
    }
  });
  return { references, targets };
}

/** Resolves only capabilities available in the surface's native registry. */
export function nativeSpecGuard(
  options?: PreflightOptions & {
    readonly icons?: readonly string[];
    readonly registry: GenUiRegistry;
  },
): (spec: UiSpec, path?: string) => RenderDiagnostic[] {
  const catalog = options?.catalog ?? catalogStructure;
  // Keep the canonical definitions for every Kimen tag while preserving the
  // app's entries for mixed trees. prepareUiSpec already checked the active catalog.
  const canonicalCatalog =
    catalog === catalogStructure
      ? undefined
      : {
          ...catalogStructure,
          components: { ...catalog.components, ...catalogStructure.components },
        };
  const guard = nativeNodeGuard(catalog, options?.registry ?? {}, new Set(options?.icons));
  return (spec, path = 'root') => {
    if (canonicalCatalog) {
      const canonical = validatePlainData(
        spec,
        { ...options, catalog: canonicalCatalog },
        undefined,
        {
          rootPath: path,
        },
      );
      if (!canonical.ok) return canonical.issues.map(toDiagnostic);
    }
    const diagnostics = guardTree(spec.root, path, guard);
    if (diagnostics.length === 0 && canonicalCatalog) {
      const { references, targets } = nativeReferences(
        spec.root,
        path,
        catalog,
        options?.registry ?? {},
      );
      for (const [id, at] of references) {
        if (!targets.has(id))
          diagnostics.push({
            path: at,
            rule: 'unsupported-native-reference-target',
            value: id,
            message: `"${id}" must refer to an app view that exposes nativeID`,
          });
      }
    }
    return diagnostics;
  };
}

export type NativeThemeGroups = Pick<ReadonlySet<NativeComponentTag>, 'has'>;

/** Check the loaded groups before React can call any registered native view. */
export function nativeThemeDiagnostics(
  root: UiSpecNode,
  path: string,
  registry: GenUiRegistry,
  loaded: NativeThemeGroups | undefined,
): RenderDiagnostic[] {
  return guardTree(root, path, (node, at) => {
    const registration = own(registry, node.component);
    const required = new Set([
      ...(nativeEntry(node.component)?.themeGroups ?? []),
      ...(registration?.themeGroups ?? []),
    ]);
    if (!loaded && required.size === 0 && registration?.consumer) {
      return [
        {
          rule: 'missing-native-theme-provider',
          path: `${at}.component`,
          value: node.component,
          message: `${node.component} requires KimenThemeProvider`,
        },
      ];
    }
    return [...required]
      .filter((group) => !loaded?.has(group))
      .map((group) => ({
        rule: 'missing-native-theme-group',
        path: `${at}.component`,
        value: group,
        message: `${node.component} requires loaded theme group "${group}"`,
      }));
  });
}

/** The complete native verdict, shared by discovery and the rendered view. */
export function prepareNativeSpec(
  spec: unknown,
  options: PreflightOptions & {
    readonly registry: GenUiRegistry;
    readonly icons?: readonly string[];
  },
  groups: NativeThemeGroups | undefined,
): ReturnType<typeof prepareUiSpec> {
  const prepared = prepareUiSpec(spec, options, new Set(options.icons));
  if (!prepared.ok) return prepared;
  const diagnostics = nativeSpecGuard(options)(prepared.spec);
  if (diagnostics.length === 0) {
    diagnostics.push(
      ...nativeThemeDiagnostics(prepared.spec.root, 'root', options.registry, groups),
    );
  }
  return diagnostics.length ? { ok: false as const, diagnostics } : prepared;
}
