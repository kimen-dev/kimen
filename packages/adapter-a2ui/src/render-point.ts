/**
 * The adapter's single render point. Basic-only surfaces use the guarded
 * renderer as before. Extension model updates apply one guarded live batch
 * against the previous neutral tree.
 */
import type {
  ActionEvent,
  LiveOp,
  LiveSurface,
  RenderBudgets,
  RenderDiagnostic,
  RenderOptions,
  RenderResult,
  UiSpec,
  UiSpecNode,
} from '@kimen/catalog';
import { createLiveSurface, DEFAULT_RENDER_BUDGETS, renderUiSpec } from '@kimen/catalog';

/** The guarded-renderer contract the adapter depends on (injection seam, S12). */
export type GuardedRender = (input: unknown, options: RenderOptions) => RenderResult;

export interface RenderRequest {
  readonly element: Element;
  readonly spec: UiSpec;
  readonly incremental: boolean;
  readonly modelOnly: boolean;
  readonly onAction: (event: ActionEvent) => void;
  /** What goes wrong after the render: the first action the action-rate budget holds (spec 162). */
  readonly onDiagnostic: (diagnostic: RenderDiagnostic) => void;
  /** The write-backs, which stay in the adapter and spend nothing of the budget (spec 162 S9). */
  readonly isLocalAction: (event: ActionEvent) => boolean;
  readonly budgets?: Partial<RenderBudgets> | undefined;
  readonly catalogSchemaVersion?: string | undefined;
}

export type SurfaceRenderer = (request: RenderRequest) => RenderResult;

function renderOptions(request: RenderRequest): RenderOptions {
  return {
    isLocalAction: request.isLocalAction,
    onAction: request.onAction,
    onDiagnostic: request.onDiagnostic,
    surface: request.element,
    ...(request.budgets !== undefined ? { budgets: request.budgets } : {}),
    ...(request.catalogSchemaVersion !== undefined
      ? { catalogSchemaVersion: request.catalogSchemaVersion }
      : {}),
  };
}

interface IdentifiedTree {
  readonly root: UiSpecNode & { readonly id: string };
  readonly paths: ReadonlyMap<string, string>;
}

/** Live ops and event routes both address nodes independently of DOM order. */
function identify(root: UiSpecNode): IdentifiedTree {
  const paths = new Map<string, string>();
  function walk(node: UiSpecNode, path: string): IdentifiedTree['root'] {
    const id = node.id ?? `a2ui-live-${String(paths.size)}`;
    paths.set(id, path);
    const slots = Object.fromEntries(
      Object.entries(node.slots ?? {}).map(([slot, children]) => [
        slot,
        children.map((child, index) =>
          typeof child === 'string'
            ? child
            : walk(child, `${path}.slots.${slot}[${String(index)}]`),
        ),
      ]),
    );
    return { ...node, id, slots };
  }
  return { paths, root: walk(root, 'root') };
}

/**
 * Produces edits when the tree's shape and event bindings are stable. Text in
 * a text-only slot uses a live text op. Other structural changes use a
 * guarded root replacement, subject to the live renderer's user-state checks.
 */
function diffNode(before: UiSpecNode, after: UiSpecNode, ops: LiveOp[]): boolean {
  const id = after.id;
  if (
    id === undefined ||
    id !== before.id ||
    before.component !== after.component ||
    JSON.stringify(before.action) !== JSON.stringify(after.action)
  ) {
    return false;
  }
  const oldProps = before.props ?? {};
  const newProps = after.props ?? {};
  const props = Object.fromEntries(
    [...new Set([...Object.keys(oldProps), ...Object.keys(newProps)])]
      .filter((name) => oldProps[name] !== newProps[name])
      .map((name) => [name, newProps[name] ?? null]),
  );
  if (Object.keys(props).length !== 0) {
    ops.push({ id, op: 'set', props });
  }

  const oldSlots = before.slots ?? {};
  const newSlots = after.slots ?? {};
  for (const slot of new Set([...Object.keys(oldSlots), ...Object.keys(newSlots)])) {
    const oldChildren = oldSlots[slot] ?? [];
    const newChildren = newSlots[slot] ?? [];
    if (
      oldChildren.every((child) => typeof child === 'string') &&
      newChildren.every((child) => typeof child === 'string')
    ) {
      if (JSON.stringify(oldChildren) !== JSON.stringify(newChildren)) {
        // Live text ranges only address a whole slot. Keep exact node
        // boundaries in slots that put text next to other text or elements.
        if (newChildren.length > 1 || newChildren[0] === '') return false;
        ops.push({ id, op: 'text', slot, text: newChildren[0] ?? '' });
      }
      continue;
    }
    if (oldChildren.length !== newChildren.length) return false;
    for (const [index, child] of newChildren.entries()) {
      const previous = oldChildren[index];
      if (typeof child === 'string' || typeof previous === 'string' || previous === undefined) {
        if (child !== previous) return false;
      } else if (!diffNode(previous, child, ops)) {
        return false;
      }
    }
  }
  return true;
}

/** Creates one renderer lifecycle for a single A2UI surface. */
export function createSurfaceRenderer(render?: GuardedRender): SurfaceRenderer {
  let current:
    | {
        readonly live: LiveSurface;
        readonly request: RenderRequest;
        readonly tree: IdentifiedTree;
      }
    | undefined;

  return (request) => {
    if (render !== undefined || !request.incremental) {
      const result = (render ?? renderUiSpec)(request.spec, renderOptions(request));
      if (result.ok) current = undefined;
      return result;
    }

    const tree = identify(request.spec.root);
    if (
      current !== undefined &&
      request.modelOnly &&
      JSON.stringify(current.request.spec.actions) === JSON.stringify(request.spec.actions)
    ) {
      const ops: LiveOp[] = [];
      const live = current.live;
      const result = live.apply({
        ops: diffNode(current.tree.root, tree.root, ops)
          ? ops
          : [{ id: current.tree.root.id, node: tree.root, op: 'replace' }],
      });
      if (result.ok) current = { live, request, tree };
      return result;
    }

    const budgets = { ...DEFAULT_RENDER_BUDGETS, ...request.budgets };
    const live = createLiveSurface({
      ...renderOptions(request),
      actions: request.spec.actions ?? [],
      // One A2UI revision is atomic. The resulting state still has the
      // host's render budgets, independent of how many props it patches.
      batchBudgets: { maxBytes: 8 * 1024 * 1024, maxOps: 2 * budgets.maxNodes },
      isLocalAction: (event) => {
        const owner = current?.live === live ? current : { request, tree };
        const path = owner.tree.paths.get(event.id ?? '');
        return path !== undefined && owner.request.isLocalAction({ ...event, path });
      },
      onAction: (event) => {
        const owner = current?.live === live ? current : { request, tree };
        const path = owner.tree.paths.get(event.id ?? '');
        if (path !== undefined) owner.request.onAction({ ...event, path });
      },
      replaceContents: true,
    });
    const result = live.apply({ ops: [{ node: tree.root, op: 'insert' }] });
    if (result.ok) current = { live, request, tree };
    return result;
  };
}
