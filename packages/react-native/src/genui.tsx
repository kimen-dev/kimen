import { createActionGate } from '#kimen-shared/catalog-action-budget';
import { projectActionDetail, serializeFilterState } from '#kimen-shared/catalog-action-detail';
import { liveActionData, matchesConstraint } from '#kimen-shared/catalog-action-payload';
import { createPreparedStream, prepareUiSpec } from '#kimen-shared/catalog-prepare';
import {
  DEFAULT_ACTION_BURST,
  DEFAULT_ACTION_REFILL_MS,
} from '#kimen-shared/catalog-action-budget';
import { chartProperty, readChartProp } from '#kimen-shared/catalog-chart-props';
import { catalogStructure } from '#kimen-shared/catalog-structure';
import {
  createElement,
  use,
  useEffect,
  useEffectEvent,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { Text } from 'react-native';

import type {
  ActionEvent,
  PreflightOptions,
  RenderDiagnostic,
  RenderResult,
} from '../../catalog/src/prepare.js';
import type { Catalog, UiSpecNode } from '../../catalog/src/validate.js';
import {
  controlledFields,
  nativeBindings,
  nativeEntry,
  nativeReferences,
  nativeSpecGuard,
  nativeThemeDiagnostics,
} from './genui-plan.js';
import type { NativeThemeGroups } from './genui-plan.js';
import type { GenUiRegistry } from './genui-surface-registry.js';
import { snapshotRegistry } from './genui-surface-registry.js';
import { nativeSlotMode } from './genui-slots.js';
import { cancelNavigationFor } from './navigation.js';
import { Theme, useThemeContext } from './theme-context.js';

export type {
  GenUiConsumerMapping,
  GenUiRegistration,
  GenUiRegistry,
} from './genui-surface-registry.js';
export type {
  ActionEvent,
  PreflightOptions,
  RenderBudgets,
  RenderDiagnostic,
  RenderResult,
} from '../../catalog/src/prepare.js';
export type {
  ActionData,
  ActionDetailField,
  ActionDetails,
  ActionScalar,
  ActionScalarValue,
  ScalarDetailField,
} from '../../catalog/src/action-detail.js';
export type { ChartPropKind } from '../../catalog/src/chart-props.js';
export type {
  Catalog,
  CatalogEntry,
  CatalogPropConstraint,
  CatalogPropGuidance,
  CatalogSceneConstraint,
  ValidationContext,
} from '../../catalog/src/validate.js';

/** Trusted settings for the guarded native surface. */
export interface GenUiOptions extends PreflightOptions {
  /** Native views and theme group requirements explicitly offered by this surface. */
  readonly registry: GenUiRegistry;
  /** Names explicitly offered to a spec. Import each corresponding native glyph. */
  readonly icons?: readonly string[];
}

/** Trusted callbacks shared by complete and progressive surfaces. */
export interface ActionChannels {
  /** Receives one report for each delivered declared action. */
  readonly onAction?: (event: ActionEvent) => void;
  /** Receives structured rejections and the first action-rate hold. */
  readonly onDiagnostic?: (diagnostic: RenderDiagnostic) => void;
  /** Trusted host-only action classification, exempting local reports from throttling. */
  readonly isLocalAction?: (event: ActionEvent) => boolean;
}

/** Properties for a guarded complete-spec surface inside KimenThemeProvider. */
export interface KiGenUiViewProps extends ActionChannels {
  readonly spec: unknown;
  readonly options: GenUiOptions;
}

/** Validate a replacement before rendering. React preserves matching native view identities. */
export function KiGenUiView({
  spec,
  options: supplied,
  ...channels
}: KiGenUiViewProps): ReactElement | null {
  const options = useMemo(
    () => ({ ...supplied, registry: snapshotRegistry(supplied.registry) }),
    [supplied],
  );
  const groups = use(Theme)?.groups;
  const result = useMemo(() => {
    const prepared = prepareUiSpec(spec, options, new Set(options.icons));
    if (!prepared.ok) return prepared;
    const diagnostics = nativeSpecGuard(options)(prepared.spec);
    if (diagnostics.length === 0) {
      diagnostics.push(
        ...nativeThemeDiagnostics(prepared.spec.root, 'root', options.registry, groups),
      );
    }
    return diagnostics.length ? { ok: false as const, diagnostics } : prepared;
  }, [spec, options, groups]);
  const onDiagnostic = useEffectEvent((diagnostic: RenderDiagnostic) =>
    channels.onDiagnostic?.(diagnostic),
  );
  useEffect(() => {
    for (const diagnostic of result.diagnostics) onDiagnostic(diagnostic);
  }, [result]);
  return result.ok ? (
    <Surface
      roots={[{ node: result.spec.root, path: 'root' }]}
      options={options}
      channels={channels}
    />
  ) : null;
}

interface Root {
  readonly node: UiSpecNode;
  readonly path: string;
}

interface StreamSnapshot {
  readonly roots: readonly Root[];
  readonly diagnostic: RenderDiagnostic | undefined;
}

interface StreamState {
  readonly key: number;
  readonly options: GenUiOptions;
  readonly subscribe: (listener: () => void) => () => void;
  readonly snapshot: () => StreamSnapshot;
  readonly connect: (groups: NativeThemeGroups | undefined) => () => void;
  readonly rejectTheme: (index: number, diagnostic: RenderDiagnostic) => void;
}

const streamState = new WeakMap<KiGenUiStream, StreamState>();
let nextStreamKey = 0;

/** One progressive surface. Each pushed value is a complete top-level neutral node. */
export interface KiGenUiStream {
  /** Validates and attaches a subtree or returns diagnostics and halts. */
  readonly push: (node: unknown) => RenderResult;
  /** Ends the stream. Previously accepted subtrees remain visible. */
  readonly close: () => void;
}

/** Creates an empty guarded stream. Options and declared actions are fixed for its lifetime. */
export function createGenUiStream(
  options: GenUiOptions & { readonly actions?: readonly string[] },
): KiGenUiStream {
  const listeners = new Set<() => void>();
  const surfaces = new Set<{ readonly groups: NativeThemeGroups | undefined }>();
  const registry = snapshotRegistry(options.registry);
  const guard = nativeSpecGuard({ ...options, registry });
  let snapshot: StreamSnapshot = { roots: [], diagnostic: undefined };
  const publish = () => {
    for (const listener of listeners) listener();
  };
  const guarded = createPreparedStream(
    options,
    (node, path) => {
      snapshot = { ...snapshot, roots: [...snapshot.roots, { node, path }] };
      publish();
    },
    (spec, path) => {
      const diagnostics = guard(spec, path);
      if (diagnostics.length > 0) return diagnostics;
      for (const { groups } of surfaces) {
        const missing = nativeThemeDiagnostics(spec.root, path, registry, groups);
        if (missing.length > 0) return missing;
      }
      return [];
    },
    new Set(options.icons),
  );
  const stream: KiGenUiStream = {
    push(node) {
      const result = guarded.push(node);
      if (!result.ok && !snapshot.diagnostic && result.diagnostics[0]) {
        snapshot = { ...snapshot, diagnostic: result.diagnostics[0] };
        publish();
      }
      return result;
    },
    close: () => {
      guarded.close();
    },
  };
  nextStreamKey += 1;
  streamState.set(stream, {
    key: nextStreamKey,
    options: { ...options, registry },
    snapshot: () => snapshot,
    connect(groups) {
      const surface = { groups };
      surfaces.add(surface);
      return () => {
        surfaces.delete(surface);
      };
    },
    rejectTheme(index, diagnostic) {
      if (index >= snapshot.roots.length) return;
      guarded.close();
      snapshot = { roots: snapshot.roots.slice(0, index), diagnostic };
      publish();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  });
  return stream;
}

/** Properties for displaying the validated subtrees accepted by one stream. */
export interface KiGenUiStreamViewProps extends ActionChannels {
  readonly stream: KiGenUiStream;
}

/** Displays complete subtrees as they pass the same guards as a replacement. */
export function KiGenUiStreamView({ stream, ...channels }: KiGenUiStreamViewProps): ReactElement {
  const state = streamState.get(stream);
  if (!state) throw new Error('Use createGenUiStream to create the stream.');
  return <StreamSurface state={state} channels={channels} key={state.key} />;
}

function StreamSurface({ state, channels }: { state: StreamState; channels: ActionChannels }) {
  const snapshot = useSyncExternalStore(state.subscribe, state.snapshot, state.snapshot);
  const groups = use(Theme)?.groups;
  const blocked = useMemo(() => {
    for (const [index, root] of snapshot.roots.entries()) {
      const diagnostics = nativeThemeDiagnostics(
        root.node,
        root.path,
        state.options.registry,
        groups,
      );
      if (diagnostics[0]) return { index, diagnostic: diagnostics[0] };
    }
    return undefined;
  }, [snapshot.roots, state, groups]);
  useInsertionEffect(() => state.connect(groups), [state, groups]);
  useLayoutEffect(() => {
    if (blocked) state.rejectTheme(blocked.index, blocked.diagnostic);
  }, [state, blocked]);
  const onDiagnostic = useEffectEvent((diagnostic: RenderDiagnostic) =>
    channels.onDiagnostic?.(diagnostic),
  );
  useEffect(() => {
    if (snapshot.diagnostic) onDiagnostic(snapshot.diagnostic);
  }, [snapshot.diagnostic]);
  const roots = blocked ? snapshot.roots.slice(0, blocked.index) : snapshot.roots;
  return <Surface roots={roots} options={state.options} channels={channels} />;
}

type Scalar = boolean | number | string;
function SlotText({ children }: { children: string }) {
  const {
    value: { typography, tokens },
  } = useThemeContext();
  return (
    <Text style={{ ...typography['body-1'], color: tokens['ki-text-high-em'] }}>{children}</Text>
  );
}

interface Edit {
  readonly authored: Scalar | undefined;
  readonly value: Scalar | undefined;
}

interface Frame {
  readonly authored: Map<string, Scalar | undefined>;
  readonly views: Map<string, MountedView>;
}

interface MountedView {
  readonly component: ComponentType<never>;
  readonly parent: MountedView | undefined;
  readonly events: Map<string, MountedEvent>;
  identity: object;
}

interface MountedEvent {
  readonly prop: string;
  readonly action: string | undefined;
  readonly report: (detail?: unknown) => void;
  identity: object;
}

function Surface({
  roots,
  options,
  channels,
}: {
  roots: readonly Root[];
  options: GenUiOptions;
  channels: ActionChannels;
}) {
  const catalog: Catalog = options.catalog ?? catalogStructure;
  const surfaceId = useId();
  const maxActionBurst = options.budgets?.maxActionBurst ?? DEFAULT_ACTION_BURST;
  const actionRefillMs = options.budgets?.actionRefillMs ?? DEFAULT_ACTION_REFILL_MS;
  const [edits, setEdits] = useState<ReadonlyMap<string, Edit>>(() => new Map());
  const committed = useRef<{
    frame: Frame;
    gate: ReturnType<typeof createActionGate>;
    channels: ActionChannels;
  } | null>(null);
  const frame: Frame = { authored: new Map(), views: new Map() };
  const gate = useMemo(
    () =>
      createActionGate({ maxActionBurst, actionRefillMs }, (diagnostic) => {
        committed.current?.channels.onDiagnostic?.(diagnostic);
      }),
    [maxActionBurst, actionRefillMs],
  );

  useInsertionEffect(() => {
    const previous = committed.current?.frame.views;
    for (const [key, view] of frame.views) {
      const before = previous?.get(key);
      if (before?.component !== view.component || before.parent?.identity !== view.parent?.identity)
        continue;
      view.identity = before.identity;
      for (const [event, binding] of view.events) {
        const existing = before.events.get(event);
        if (existing?.prop === binding.prop && existing.action === binding.action)
          binding.identity = existing.identity;
      }
    }
    committed.current = { frame, channels, gate };
  });
  useInsertionEffect(
    () => () => {
      committed.current = null;
    },
    [],
  );
  useLayoutEffect(() => {
    const currentDraft = ([key, edit]: [string, Edit]): boolean =>
      frame.authored.has(key) && Object.is(frame.authored.get(key), edit.authored);
    if (![...edits].every(currentDraft)) {
      setEdits((previous) => new Map([...previous].filter(currentDraft)));
    }
  });

  function renderNode(
    node: UiSpecNode,
    path: string,
    key: string,
    reactKey: string,
    nativeIdFor: (id: string) => string | undefined,
    parent?: UiSpecNode,
    parentView?: MountedView,
  ): ReactElement {
    const entry = catalog.components[node.component];
    const registration = Object.hasOwn(options.registry, node.component)
      ? options.registry[node.component]
      : undefined;
    const native = nativeEntry(node.component) ?? registration?.consumer;
    if (!native || !entry || !registration)
      throw new Error('Native GenUI requires a prepared node.');
    const view: MountedView = {
      component: registration.component,
      parent: parentView,
      events: new Map(),
      identity: {},
    };
    // Visit parents first so a replaced ancestor retires its descendants' callbacks.
    frame.views.set(key, view);
    const props = node.props ?? {};
    const mapped: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(props)) {
      const field = native.props[name];
      if (!field) continue;
      const constraint = entry.props[name];
      if (constraint?.format === 'idref' && typeof value === 'string') {
        mapped[field] = nativeIdFor(value);
        continue;
      }
      const profile = chartProperty(node.component, name);
      mapped[field] =
        profile !== undefined && constraint?.structured === profile && typeof value === 'string'
          ? readChartProp(value, profile)
          : value;
    }
    const field = controlledFields[node.component];
    const authored = field === undefined ? undefined : props[field];
    frame.authored.set(key, authored);
    const edit = edits.get(key);
    if (field !== undefined && edit && Object.is(edit.authored, authored)) {
      mapped[field] = edit.value;
    }

    for (const [slot, children] of Object.entries(node.slots ?? {})) {
      const name = native.slots[slot];
      if (name === undefined) continue;
      const wrapText =
        registration.consumer !== undefined || nativeSlotMode(node.component, slot) === 'view-text';
      const content = children.map((child, index): ReactNode => {
        if (typeof child === 'string')
          return wrapText ? <SlotText key={index}>{child}</SlotText> : child;
        const identity = nodeKey(child, index);
        return renderNode(
          child,
          `${path}.slots.${slot}[${String(index)}]`,
          key + JSON.stringify([slot, identity]),
          identity,
          nativeIdFor,
          node,
          view,
        );
      });
      mapped[name] = content.length === 1 ? content[0] : content;
    }
    if (node.component === 'ki-markdown' && options.allowedUrlOrigins !== undefined) {
      mapped['allowedOrigins'] = options.allowedUrlOrigins;
    }

    const bindings = nativeBindings(node, entry, parent);
    for (const [event, name] of Object.entries(native.events)) {
      const action = Object.hasOwn(bindings, event) ? bindings[event] : undefined;
      if (
        action === undefined &&
        (field === undefined || (event !== 'change' && event !== 'input'))
      )
        continue;
      const report = (detail?: unknown): void => {
        const current = committed.current;
        if (!current) return;
        const signal = { type: event, detail };
        if (field !== undefined && (event === 'change' || event === 'input')) {
          const next = detailValue(detail, field);
          const constraint = entry.props[field];
          if (constraint && (next === undefined || matchesConstraint(next, constraint))) {
            setEdits((previous) => new Map(previous).set(key, { authored, value: next }));
          }
        }
        if (action === undefined || !current.channels.onAction) return;
        if (typeof node.action === 'string' && node.component === 'ki-prompt-input') {
          const status = props['status'] ?? 'idle';
          if (
            (event === 'ki-submit' && status !== 'idle') ||
            (event === 'ki-stop' && status !== 'streaming')
          )
            return;
        }
        const projected =
          entry.actionDetails && Object.hasOwn(entry.actionDetails, event)
            ? projectActionDetail(entry.actionDetails, signal)
            : undefined;
        if (projected === null) return;
        const payload =
          projected ??
          (event === 'click' && typeof node.action === 'string'
            ? { ...props }
            : liveActionData(
                props,
                entry,
                signal,
                (name, constraint) => {
                  const captured = detailField(detail, name);
                  const value = captured ? captured.value : (props[name] ?? constraint.default);
                  if (node.component === 'ki-filter-bar' && name === 'value')
                    return (
                      serializeFilterState(value) ?? (typeof value === 'string' ? value : undefined)
                    );
                  if (node.component === 'ki-combobox' && name === 'value' && Array.isArray(value))
                    return JSON.stringify(value);
                  return matchesConstraint(value, constraint) ? value : undefined;
                },
                Object.hasOwn(native.props, 'value'),
              ));
        const data =
          node.component === 'ki-prompt-input' &&
          typeof node.action === 'string' &&
          projected === undefined
            ? { ...payload, status: props['status'] ?? 'idle' }
            : payload;
        const report: ActionEvent = {
          action,
          ...(node.id === undefined ? {} : { id: node.id }),
          path,
          data,
          ...(projected === undefined ? {} : { detail: projected }),
        };
        const deliver = () => committed.current?.channels.onAction?.(report);
        if (current.channels.isLocalAction?.(report)) deliver();
        else
          gate.offer({
            action,
            path,
            element: view.identity,
            deliver,
            present: () => {
              const active = committed.current;
              return (
                active?.gate === gate &&
                active.frame.views.get(key)?.events.get(event)?.identity === binding.identity
              );
            },
          });
      };
      const binding: MountedEvent = { action, prop: name, report, identity: {} };
      view.events.set(event, binding);
      const reportEvent = (detail?: unknown): void => {
        const active = committed.current?.frame.views.get(key)?.events.get(event);
        if (active?.identity === binding.identity) active.report(detail);
      };
      mapped[name] = reportEvent;
      if (event === 'click' && typeof node.action === 'string' && channels.onAction) {
        cancelNavigationFor(reportEvent);
      }
    }
    if (
      node.component === 'ki-card' &&
      typeof node.action === 'string' &&
      !props['href'] &&
      channels.onAction
    ) {
      mapped['interactive'] = true;
    }
    const nativeID = node.id === undefined ? undefined : nativeIdFor(node.id);
    return createElement(registration.component as ComponentType<Record<string, unknown>>, {
      ...mapped,
      ...(nativeID === undefined ? {} : { nativeID }),
      key: reactKey,
    });
  }

  return (
    <>
      {roots.map(({ node, path }, index) => {
        const identity = nodeKey(node, index);
        const key = roots.length === 1 && path === 'root' ? identity : path;
        const refs =
          catalog === catalogStructure
            ? undefined
            : nativeReferences(node, path, catalog, options.registry).references;
        return renderNode(node, path, key, key, (id) =>
          refs?.has(id) ? `${surfaceId}/${path}/${id}` : undefined,
        );
      })}
    </>
  );
}

function nodeKey(node: UiSpecNode, index: number): string {
  return JSON.stringify([node.component, node.id ?? index]);
}

function detailField(detail: unknown, name: string): { readonly value?: unknown } | undefined {
  return typeof detail === 'object' && detail !== null
    ? Object.getOwnPropertyDescriptor(detail, name)
    : undefined;
}

function detailValue(detail: unknown, name: string): unknown {
  return detailField(detail, name)?.value;
}
