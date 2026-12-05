import { catalogStructure } from '#kimen-shared/catalog-structure';
import { validatePlainData } from '#kimen-shared/catalog-validate';
import { getIcon } from '#kimen-shared/icon-registry';
import {
  chipActivationFor,
  chipActivations,
  declaredEvents,
  dialogActionEvent,
  dialogActivation,
  hasToggleActivation,
  PROMPT_INPUT_ACTIVATIONS,
  promptInputActivations,
  toDiagnostic,
} from '#kimen-shared/catalog-prepare';
import { canonicalSlotChildren, nativeSlotMode } from './genui-slots.js';
import type { NativeComponentTag } from './generated/theme-types.js';
import type { GenUiRegistry } from './genui-registry.js';
import { canonicalGenUiViews } from './genui-registry.js';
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
  return { [entry.activationEvent ?? events[0] ?? 'click']: action };
}

function nativeNodeGuard(catalog: Catalog, registry: GenUiRegistry, icons: ReadonlySet<string>) {
  return (node: UiSpecNode, path: string, parent?: UiSpecNode): RenderDiagnostic[] => {
    const tag = node.component;
    const native = nativeEntry(tag);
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
    if (!native || !entry || !own(registry, tag)) {
      reject('unsupported-native-tag', '.component', tag);
      return issues;
    }
    for (const [name, value] of Object.entries(node.props ?? {})) {
      if (!Object.hasOwn(native.props, name) || own(entry.props, name)?.format === 'idref') {
        reject('unsupported-native-prop', `.props.${name}`, name);
      }
      if (name === 'icon' && typeof value === 'string' && (!icons.has(value) || !getIcon(value))) {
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

type NodeGuard = (node: UiSpecNode, path: string, parent?: UiSpecNode) => RenderDiagnostic[];

function guardTree(root: UiSpecNode, path: string, guard: NodeGuard): RenderDiagnostic[] {
  const diagnostics: RenderDiagnostic[] = [];
  function visit(node: UiSpecNode, path: string, parent?: UiSpecNode) {
    diagnostics.push(...guard(node, path, parent));
    for (const [slot, children] of Object.entries(node.slots ?? {})) {
      children.forEach((child, index) => {
        if (typeof child !== 'string')
          visit(child, `${path}.slots.${slot}[${String(index)}]`, node);
      });
    }
  }
  visit(root, path);
  return diagnostics;
}

/** Resolves only capabilities available in the surface's native registry. */
export function nativeSpecGuard(
  options?: PreflightOptions & {
    readonly icons?: readonly string[];
    readonly registry: GenUiRegistry;
  },
): (spec: UiSpec, path?: string) => RenderDiagnostic[] {
  const catalog = options?.catalog ?? catalogStructure;
  const guard = nativeNodeGuard(catalog, options?.registry ?? {}, new Set(options?.icons));
  return (spec, path = 'root') => {
    if (catalog !== catalogStructure) {
      const canonical = validatePlainData(
        spec,
        { ...options, catalog: catalogStructure },
        undefined,
        {
          rootPath: path,
        },
      );
      if (!canonical.ok) return canonical.issues.map(toDiagnostic);
    }
    return guardTree(spec.root, path, guard);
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
    const required = new Set([
      ...(nativeEntry(node.component)?.themeGroups ?? []),
      ...(own(registry, node.component)?.themeGroups ?? []),
    ]);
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
