import '../../../icons/ellipsis-vertical.js';
import '../../../icons/list.js';
import '../../../icons/maximize-2.js';
import '../../../icons/plus.js';
import '../../../icons/trash-2.js';
import '../../../icons/zoom-in.js';
import '../../../icons/zoom-out.js';
import {
  AttrDeserialize,
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { isServer } from '../../utils/is-server';

import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import type { KiMenuSelectDetail } from '../ki-menu/ki-menu';
import {
  type KiWorkflowNodeStatus,
  workflowStatus,
} from '../ki-workflow-node/workflow-node-status';
import {
  DIRECTIONS,
  edgeCurve,
  fitView,
  GRID,
  INITIAL_VIEW,
  type Point,
  pointInWorld,
  pinchView,
  revealView,
  snap,
  type View,
  zoomAt,
} from './workflow-geometry';
import {
  edgeKey,
  type KiWorkflowChangeDetail,
  type KiWorkflowEdge,
  type KiWorkflowNodeData,
  readEdges,
  validEdges,
  validNodes,
} from './workflow-graph';

type Direction = keyof typeof DIRECTIONS;
type Gesture = {
  pointer: number;
  start: Point;
  view: View;
  moved: boolean;
} & (
  | { kind: 'pan' }
  | { kind: 'edge'; key: string }
  | { kind: 'move'; node: KiWorkflowNodeData }
  | { kind: 'connect'; node: KiWorkflowNodeData }
);
type DrawnEdge = { key: string; edge: KiWorkflowEdge } & ReturnType<typeof edgeCurve>;
interface PendingEdit {
  revision: number;
  focus: string | undefined;
  select: string | undefined;
  message: string;
}

const EMPTY_GRAPH: KiWorkflowChangeDetail = { nodes: [], edges: [] };
const EDIT_ANCHOR = 'workflow-edit';
const NODE_INTERVAL = 176;

function touchSpan(touches: Iterable<Point>) {
  const [first, second] = [...touches] as [Point, Point];
  return {
    midpoint: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
    distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
  };
}

function stepChildren(host: HTMLElement, rtl: boolean): KiWorkflowNodeData[] {
  return [...host.children]
    .filter((child) => child.localName === 'ki-workflow-node' && !child.slot)
    .map((child, index) => {
      const stepId = child.getAttribute('step-id') ?? '';
      const heading = child.getAttribute('heading') ?? '';
      const x = child.getAttribute('x');
      const y = child.getAttribute('y');
      const status = child.getAttribute('status') as KiWorkflowNodeStatus | null;
      const statusText = child.getAttribute('status-text');
      const icon = child.getAttribute('icon-name');
      return {
        id: stepId === '' ? child.id : stepId,
        type: child.getAttribute('type') ?? '',
        title: heading === '' ? ((child as Node).textContent ?? '').trim() : heading,
        ...(status ? { status } : {}),
        ...(statusText ? { statusText } : {}),
        ...(icon ? { icon } : {}),
        x: x === null ? index * NODE_INTERVAL * (rtl ? -1 : 1) : Number(x),
        y: y === null ? 0 : Number(y),
      };
    });
}

// A proposal edits topology and positions. Live execution status and copy
// may change independently while the application is deciding.
function graphRevision({ nodes, edges }: KiWorkflowChangeDetail): string {
  return JSON.stringify([
    nodes.map(({ id, x, y }) => [id, x, y]),
    edges.map(({ from, to }) => [from, to]),
  ]);
}

/**
 * An inspectable workflow graph with step status, connections, and a list view.
 *
 * @whenToUse Show a branching workflow. Supply nodes and edges, or direct step children.
 * @whenNotToUse Use ki-stepper for a linear process or a static list for simple status.
 * @catalogAction ki-node-activate
 * @slot - Direct ki-workflow-node declarations in reading order.
 * @slot action - An optional host-owned action, such as Run.
 * @part canvas - The named viewport.
 * @part step - The focusable group wrapping a card.
 * @part connection - A visible edge path.
 * @part connection-label - A visible edge label.
 * @part view-controls - Zoom and list controls.
 * @part edit-controls - Add, actions, and delete controls.
 * @part step-card - The surface of each rendered step card.
 * @part step-type - The rendered step category.
 * @part step-heading - The rendered step title.
 * @part step-status - The rendered step status.
 * @part input-port - The rendered step input port.
 * @part output-port - The rendered step output port.
 * @part list - The ordered workflow steps in list view.
 */
@Component({ tag: 'ki-workflow', shadow: true, styleUrl: 'ki-workflow.css' })
export class KiWorkflow {
  @Element() private host!: HTMLElement;

  /** Stable accessible name of the workflow.
   * @catalogRequired Name the graph in guarded specs.
   */
  @Prop() label = 'Workflow';

  // Read the own property before Stencil's class field initializes over it.
  private upgradeNodes = Object.getOwnPropertyDescriptor(this, 'nodes')
    ?.value as KiWorkflow['nodes'];

  /** Steps in reading order. Omit to use direct ki-workflow-node children. */
  @Prop({ attribute: null }) nodes?: readonly KiWorkflowNodeData[];

  /**
   * Directed links by step ID. In HTML and guarded specs use a JSON array.
   * @attributeType string
   */
  @Prop() get edges(): readonly KiWorkflowEdge[] {
    return this.edgeData;
  }

  set edges(value: readonly KiWorkflowEdge[] | string | null | undefined) {
    this.edgeData = typeof value === 'string' ? readEdges(value) : (value ?? []);
  }

  /** Enables edit proposals for use by a host application.
   * @catalogExclude Editing is available to application hosts.
   */
  @Prop({ reflect: true }) editable = false;

  /** ID of the selected step. Changes when a step is opened. */
  @Prop({ mutable: true, reflect: true }) selected = '';

  /** Shows the ordered list. */
  @Prop({ mutable: true, reflect: true }) listView = false;

  /** Accessible name of the view controls. */
  @Prop() viewControlsLabel = 'Workflow view';
  /** Accessible name of the editing controls. */
  @Prop() editControlsLabel = 'Edit workflow';
  /** Zoom-in control label. */
  @Prop() zoomInLabel = 'Zoom in';
  /** Zoom-out control label. */
  @Prop() zoomOutLabel = 'Zoom out';
  /** Fit control label. */
  @Prop() fitLabel = 'Fit to view';
  /** Switch-to-list control label. */
  @Prop() listLabel = 'Show list';
  /** Switch-to-canvas control label. */
  @Prop() canvasLabel = 'Show canvas';
  /** Text shown when the workflow has no steps. */
  @Prop() emptyLabel = 'No steps';
  /** Step creation action. */
  @Prop() addLabel = 'Add step';
  /** Menu trigger label. */
  @Prop() actionsLabel = 'Workflow actions';
  /** Step deletion action. */
  @Prop() deleteStepLabel = 'Delete step';
  /** Connection deletion action. */
  @Prop() deleteConnectionLabel = 'Delete connection';
  /** Label of the menu group for adding connections. */
  @Prop() connectLabel = 'Connect to';
  /** Label of the menu group for removing connections. */
  @Prop() disconnectLabel = 'Remove connection to';
  /** Label of the menu group for moving a step. */
  @Prop() moveLabel = 'Move step';
  /** Move-left action. */
  @Prop() moveLeftLabel = 'Move left';
  /** Move-right action. */
  @Prop() moveRightLabel = 'Move right';
  /** Move-up action. */
  @Prop() moveUpLabel = 'Move up';
  /** Move-down action. */
  @Prop() moveDownLabel = 'Move down';
  /** Title of a proposed new step. Replaces {number} with its sequence number. */
  @Prop() newStepLabel = 'New step {number}';
  /** Type caption of a proposed new step. */
  @Prop() newStepType = 'Action';
  /** Prefix for outgoing connections in the list. */
  @Prop() connectionsLabel = 'Connections';
  /** Status label for a completed step. */
  @Prop() doneLabel = 'Done';
  /** Status label for a running step. */
  @Prop() runningLabel = 'Running';
  /** Status label for a waiting step. */
  @Prop() waitingLabel = 'Waiting';
  /** Status label for a failed step. */
  @Prop() failedLabel = 'Failed';
  /** Label qualifying an active connection in the list. */
  @Prop() activeLabel = 'Active';
  /** Polite edit confirmation. Replaces {action} with the localized action name. */
  @Prop() updatedLabel = 'Workflow updated: {action}';
  /** Polite zoom announcement. Replaces {percent} with the current percent. */
  @Prop() zoomLabel = 'Zoom {percent}%';

  /** Reports a step opened from the canvas or list. */
  @Event({ eventName: 'ki-node-activate', cancelable: false })
  nodeActivate!: EventEmitter<{ id: string }>;

  /** Reports proposed graph data. Apply nodes and edges to confirm the edit. */
  @Event({ eventName: 'ki-change', cancelable: false })
  change!: EventEmitter<KiWorkflowChangeDetail>;

  @State() private graph = EMPTY_GRAPH;
  @State() private view = INITIAL_VIEW;
  @State() private current = '';
  @State() private selectedEdge = '';
  @State() private drawn: readonly DrawnEdge[] = [];
  @State() private draft: Point | undefined;
  @State() private connection: { point: Point; target: string | undefined } | undefined;
  @State() private announcement = { id: 0, text: '' };
  @State() private preview = '';

  private edgeData: readonly KiWorkflowEdge[] = [];
  private renderedView = INITIAL_VIEW;
  private viewport: HTMLElement | undefined;
  private world: HTMLElement | undefined;
  private directionProbe: HTMLElement | undefined;
  private observer?: MutationObserver;
  private resize: ResizeObserver | undefined;
  private observed = new Set<HTMLElement>();
  private autoFit = true;
  private gesture: Gesture | undefined;
  private ports = new Map<string, { input: Point; output: Point }>();
  private outgoing = new Map<string, KiWorkflowEdge[]>();
  private titles = new Map<string, string>();
  private graphDirty = true;
  private layoutDirty = true;
  private autoLayoutRtl = false;
  private revision = 0;
  private committedGraph = '';
  private pending = new Map<string, PendingEdit>();
  private touches = new Map<number, Point>();
  private pinch: { midpoint: Point; distance: number; view: View } | undefined;
  private focusAfterRender: string | undefined;

  private unwatchLocale: (() => void) | undefined;

  constructor() {
    if (this.upgradeNodes !== undefined) {
      this.nodes = this.upgradeNodes;
      this.upgradeNodes = undefined;
    }
  }

  private text(key: string, value: string): string {
    return localizer(this.host, 'ki-workflow')(key, value);
  }

  connectedCallback() {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    if (isServer) return;
    this.observer = new MutationObserver(() => {
      this.syncGraph();
    });
    this.observer.observe(this.host, {
      attributes: true,
      attributeFilter: [
        'step-id',
        'slot',
        'id',
        'type',
        'heading',
        'status',
        'status-text',
        'icon',
        'x',
        'y',
      ],
      childList: true,
      characterData: true,
      subtree: true,
    });
    if (this.graph !== EMPTY_GRAPH) this.syncGraph();
  }

  disconnectedCallback() {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.cancelGesture();
    this.unobserveLayout();
    this.pending.clear();
  }

  @AttrDeserialize('edges')
  protected deserializeEdges(value: string | null): readonly KiWorkflowEdge[] {
    return value === null ? [] : readEdges(value);
  }

  @Watch('nodes')
  @Watch('edges')
  private syncGraph() {
    this.autoLayoutRtl = this.rtl;
    const nodes = validNodes(this.nodes ?? stepChildren(this.host, this.autoLayoutRtl));
    const edges = validEdges(this.edges, nodes);
    const previous = this.graph;
    const activeId = this.host.shadowRoot?.activeElement?.getAttribute('data-step');
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const fallback = (id: string) => {
      const index = previous.nodes.findIndex((node) => node.id === id);
      return nodes[Math.min(Math.max(0, index), nodes.length - 1)]?.id ?? '';
    };
    const removedFocus = previous.nodes.some(({ id }) => id === activeId)
      ? activeId
      : this.focusAfterRender;
    if (removedFocus && !byId.has(removedFocus)) this.focusAfterRender = fallback(removedFocus);
    if (!byId.has(this.current)) {
      this.current = byId.has(this.selected) ? this.selected : fallback(this.current);
    }
    if (!byId.has(this.selected) && previous.nodes.some(({ id }) => id === this.selected)) {
      this.selected = '';
    }
    if (!edges.some((edge) => edgeKey(edge) === this.selectedEdge)) this.selectedEdge = '';

    const positionChanged = (before: KiWorkflowNodeData) => {
      const after = byId.get(before.id);
      return before.x !== after?.x || before.y !== after.y;
    };
    const gesture = this.gesture;
    if (gesture?.kind === 'move' || gesture?.kind === 'connect') {
      const target = this.connection?.target;
      const before = target && previous.nodes.find(({ id }) => id === target);
      if (
        positionChanged(gesture.node) ||
        (before && positionChanged(before)) ||
        edges.some(({ from, to }) => from === gesture.node.id && to === target)
      ) {
        this.cancelGesture();
      }
    } else if (gesture?.kind === 'edge' && !edges.some((edge) => edgeKey(edge) === gesture.key)) {
      this.cancelGesture();
    }

    this.titles = new Map(nodes.map(({ id, title }) => [id, title]));
    this.outgoing = new Map();
    for (const edge of edges) {
      const outgoing = this.outgoing.get(edge.from);
      if (outgoing) outgoing.push(edge);
      else this.outgoing.set(edge.from, [edge]);
    }
    this.graphDirty = true;
    this.layoutDirty = true;
    this.graph = { nodes, edges };
  }

  @Watch('editable')
  private onEditable() {
    if (!this.editable) this.cancelGesture();
  }

  @Watch('listView')
  private onListView() {
    this.cancelGesture();
    if (this.listView) {
      this.unobserveLayout();
      this.drawn = [];
    }
    this.layoutDirty = true;
  }

  @Watch('selected')
  private onSelected() {
    if (this.selected) this.selectedEdge = '';
    if (
      this.graph.nodes.some(({ id }) => id === this.selected) &&
      !this.world?.contains(this.host.shadowRoot?.activeElement ?? null)
    ) {
      this.current = this.selected;
    }
  }

  componentWillLoad() {
    // Include properties assigned immediately after insertion, before Stencil
    // enables its property watchers.
    this.syncGraph();
  }

  componentDidRender() {
    if (isServer) return;
    if (this.graphDirty) {
      this.graphDirty = false;
      this.confirmEdit();
    }
    if (this.focusAfterRender !== undefined) {
      const id = this.focusAfterRender;
      this.focusAfterRender = undefined;
      if (id) {
        this.current = id;
        this.focusStep(id);
      } else {
        this.host.shadowRoot?.getElementById('toggle-view')?.focus();
      }
    }
    if (!this.listView && this.layoutDirty) {
      // Only a render can consume an invalidation for pending graph or view state.
      this.layoutDirty = false;
      this.observeLayout();
      this.layout();
    }
  }

  private confirmEdit() {
    const key = graphRevision(this.graph);
    if (key === this.committedGraph) return;
    this.committedGraph = key;
    const base = this.revision++;
    const pending = this.pending.get(key);
    if (!pending) {
      // An independent host revision supersedes all outstanding proposals.
      this.pending.clear();
      return;
    }

    this.pending.delete(key);
    this.announce(pending.message);
    // A delayed snapshot can still be acknowledged after another proposal.
    // Only the current revision can change selection or request focus.
    if (pending.revision !== base) return;
    if (pending.focus !== undefined && this.host.shadowRoot?.activeElement) {
      this.focusAfterRender = pending.focus;
    }
    if (pending.select !== undefined) this.selected = pending.select;
  }

  private observeLayout() {
    if (!this.viewport) return;
    if (!this.resize) {
      this.resize = new ResizeObserver(this.layout);
      this.resize.observe(this.viewport);
      if (this.directionProbe) this.resize.observe(this.directionProbe);
      this.viewport.addEventListener('wheel', this.onWheel, { passive: false });
    }
    const steps = new Set(this.steps());
    for (const step of this.observed) {
      if (!steps.has(step)) this.resize.unobserve(step);
    }
    for (const step of steps) {
      if (!this.observed.has(step)) this.resize.observe(step);
    }
    this.observed = steps;
  }

  private unobserveLayout() {
    this.resize?.disconnect();
    this.resize = undefined;
    this.viewport?.removeEventListener('wheel', this.onWheel);
    this.observed.clear();
  }

  private steps() {
    return [...(this.world?.querySelectorAll<HTMLElement>('[data-step]') ?? [])];
  }

  private get rtl() {
    return this.host.matches(':dir(rtl)');
  }

  private layout = () => {
    if (this.layoutDirty || !this.viewport?.clientWidth || !this.world || this.listView) return;
    if (this.nodes === undefined && this.autoLayoutRtl !== this.rtl) {
      this.syncGraph();
      return;
    }
    const rect = this.world.getBoundingClientRect();
    const transform = { x: rect.x, y: rect.y, scale: this.renderedView.scale };
    const portCentre = ({ x, y, width, height }: DOMRect): Point =>
      pointInWorld({ x: x + width / 2, y: y + height / 2 }, transform);
    const ports = new Map<string, { input: Point; output: Point }>();
    for (const step of this.steps()) {
      const id = step.getAttribute('data-step') ?? '';
      const shadow = step.firstElementChild?.shadowRoot;
      const input = shadow?.querySelector('[part="input-port"]')?.getBoundingClientRect();
      const output = shadow?.querySelector('[part="output-port"]')?.getBoundingClientRect();
      if (input && output) {
        ports.set(id, { input: portCentre(input), output: portCentre(output) });
      }
    }
    if (this.autoFit && ports.size && ports.size === this.graph.nodes.length) {
      this.fit();
      // Measure at the final fit so rounded DOM bounds give the same paths on
      // a fresh mount and after a live resize or theme change.
      if (this.view !== this.renderedView) return;
    }
    this.ports = ports;
    const direction = this.rtl ? -1 : 1;
    const drawn = this.graph.edges.flatMap((edge) => {
      const from = ports.get(edge.from)?.output;
      const to = ports.get(edge.to)?.input;
      return from && to ? [{ key: edgeKey(edge), edge, ...edgeCurve(from, to, direction) }] : [];
    });
    if (
      drawn.length !== this.drawn.length ||
      drawn.some((item, index) => {
        const last = this.drawn[index];
        return item.edge !== last?.edge || item.path !== last.path;
      })
    )
      this.drawn = drawn;
    this.updatePreview();
  };

  private updatePreview() {
    const source =
      this.gesture?.kind === 'connect' ? this.ports.get(this.gesture.node.id)?.output : undefined;
    const target = this.connection?.target;
    const point = (target ? this.ports.get(target)?.input : undefined) ?? this.connection?.point;
    const preview = source && point ? edgeCurve(source, point, this.rtl ? -1 : 1).path : '';
    if (preview !== this.preview) this.preview = preview;
  }

  private fit = () => {
    if (!this.viewport || !this.world) return;
    this.autoFit = true;
    const steps = this.steps();
    if (!steps.length) {
      this.view = INITIAL_VIEW;
      return;
    }
    // Positions are authored in canvas units. Measure the untransformed
    // boxes so a refit cannot drift with the previous pan or zoom.
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [index, node] of this.graph.nodes.entries()) {
      const step = steps[index];
      if (!step) return;
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x + step.offsetWidth);
      maxY = Math.max(maxY, node.y + step.offsetHeight);
    }
    const fitted = fitView(
      {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      },
      this.viewport.clientWidth,
      this.viewport.clientHeight,
      GRID,
    );
    if (fitted.x !== this.view.x || fitted.y !== this.view.y || fitted.scale !== this.view.scale) {
      this.layoutDirty = true;
      this.view = fitted;
    }
  };

  private reveal(step: HTMLElement) {
    if (!this.viewport || this.listView) return;
    const next = revealView(
      this.view,
      this.renderedView,
      this.viewport.getBoundingClientRect(),
      step.getBoundingClientRect(),
    );
    if (next.x !== this.view.x || next.y !== this.view.y) {
      this.autoFit = false;
      this.view = next;
    }
  }

  private focusStep(id: string) {
    const scope = this.listView ? this.host.shadowRoot?.querySelector('[part="list"]') : this.world;
    const steps = scope?.querySelectorAll<HTMLElement>('[data-step]');
    const target = [...(steps ?? [])].find((step) => step.getAttribute('data-step') === id);
    if (!target) return;
    if (target === this.host.shadowRoot?.activeElement) this.reveal(target);
    else target.focus({ preventScroll: !this.listView });
  }

  private viewportPoint(event: MouseEvent): Point {
    const rect = this.viewport?.getBoundingClientRect();
    return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) };
  }

  private zoom(factor: number, point?: Point) {
    if (!this.viewport) return;
    this.autoFit = false;
    this.view = zoomAt(
      this.view,
      point ?? { x: this.viewport.clientWidth / 2, y: this.viewport.clientHeight / 2 },
      factor,
    );
    this.announceZoom();
  }

  private announceZoom() {
    this.announce(
      this.text('zoomLabel', this.zoomLabel).replace(
        '{percent}',
        String(Math.round(this.view.scale * 100)),
      ),
    );
  }

  private announce(text: string) {
    this.announcement = { id: this.announcement.id + 1, text };
  }

  private onWheel = (event: WheelEvent) => {
    if ((!event.ctrlKey && !event.metaKey) || !event.deltaY) return;
    event.preventDefault();
    this.zoom(event.deltaY < 0 ? 1.1 : 1 / 1.1, this.viewportPoint(event));
  };

  private onCanvasKey = (event: KeyboardEvent) => {
    if (event.target !== this.viewport || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = Object.hasOwn(DIRECTIONS, event.key)
      ? DIRECTIONS[event.key as Direction]
      : undefined;
    if (direction) {
      this.autoFit = false;
      this.view = {
        ...this.view,
        x: this.view.x - direction.x * GRID * 2,
        y: this.view.y - direction.y * GRID * 2,
      };
    } else if (event.key === '+' || event.key === '=') this.zoom(1.25);
    else if (event.key === '-') this.zoom(0.8);
    else if (event.key === '0') this.fit();
    else if (event.key === 'Escape') this.clearSelection();
    else if (this.editable && event.key === 'Delete' && this.selectedEdge) this.deleteSelected();
    else return;
    event.preventDefault();
  };

  private openStep(id: string) {
    this.selectedEdge = '';
    this.selected = id;
    this.current = id;
    this.nodeActivate.emit({ id });
  }

  private clearSelection() {
    this.selected = '';
    this.selectedEdge = '';
  }

  private onStepKey(event: KeyboardEvent, node: KiWorkflowNodeData) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = Object.hasOwn(DIRECTIONS, event.key)
      ? DIRECTIONS[event.key as Direction]
      : undefined;
    if (this.editable && event.shiftKey && direction) this.moveStep(node, direction);
    else if (event.key === 'Enter' || event.key === ' ') {
      startKeyboardPress(event);
      if (!event.repeat) this.openStep(node.id);
    } else if (event.key === 'Escape') this.clearSelection();
    else if (event.key === 'Delete' && this.editable) this.deleteStep(node.id);
    else if (direction || event.key === 'Home' || event.key === 'End') {
      const id = this.adjacentStep(node, event.key);
      if (id) this.focusStep(id);
    } else return;
    event.preventDefault();
  }

  private adjacentStep(node: KiWorkflowNodeData, key: string): string | undefined {
    const { nodes, edges } = this.graph;
    if (key === 'Home') return nodes[0]?.id;
    if (key === 'End') return nodes.at(-1)?.id;
    const incoming = edges.find(({ to }) => to === node.id);
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const outgoing = (key === 'ArrowRight') !== this.rtl;
      return outgoing ? edges.find(({ from }) => from === node.id)?.to : incoming?.from;
    }
    const siblings = incoming
      ? nodes
          .filter(({ id }) => edges.some(({ from, to }) => from === incoming.from && to === id))
          .sort((a, b) => a.y - b.y)
      : nodes;
    return siblings[siblings.indexOf(node) + (key === 'ArrowDown' ? 1 : -1)]?.id;
  }

  private onPointerDown = (event: PointerEvent) => {
    if (!this.viewport || event.button !== 0) return;
    if (event.pointerType === 'touch') {
      if (this.touches.size === 2 || (this.gesture && !this.touches.size)) return;
      this.touches.set(event.pointerId, this.viewportPoint(event));
      if (this.touches.size === 2) {
        this.pinch = { ...touchSpan(this.touches.values()), view: this.view };
        this.gesture = undefined;
        this.clearDraft();
        this.viewport.setPointerCapture(event.pointerId);
        event.preventDefault();
        return;
      }
    } else if (!event.isPrimary || this.gesture || this.touches.size) return;
    const path = event.composedPath();
    const step = path.find(
      (target) => target instanceof HTMLElement && target.hasAttribute('data-step'),
    ) as HTMLElement | undefined;
    const node = this.graph.nodes.find(({ id }) => id === step?.getAttribute('data-step'));
    const edge = (event.target as Element | null)?.getAttribute('data-edge');
    const start = {
      pointer: event.pointerId,
      start: this.viewportPoint(event),
      view: this.view,
      moved: false,
    };
    if (edge) this.gesture = { ...start, kind: 'edge', key: edge };
    else if (node) {
      const port = path.some(
        (target) => target instanceof HTMLElement && target.getAttribute('part') === 'output-port',
      );
      this.gesture = { ...start, kind: this.editable && port ? 'connect' : 'move', node };
    } else this.gesture = { ...start, kind: 'pan' };
    this.viewport.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  private connectionTarget(event: PointerEvent, from: string) {
    const bounds = this.viewport?.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    if (!bounds || x < bounds.left || x >= bounds.right || y < bounds.top || y >= bounds.bottom) {
      return undefined;
    }
    const hit = this.host.shadowRoot?.elementFromPoint(x, y)?.closest('[data-step]');
    const id = hit?.getAttribute('data-step');
    return id && this.world?.contains(hit ?? null) && this.canConnect(from, id) ? id : undefined;
  }

  private onPointerMove = (event: PointerEvent) => {
    const point = this.viewportPoint(event);
    if (this.touches.has(event.pointerId)) {
      this.touches.set(event.pointerId, point);
      if (this.pinch) {
        const { midpoint, distance } = touchSpan(this.touches.values());
        this.autoFit = false;
        this.view = pinchView(
          this.pinch.view,
          this.pinch.midpoint,
          midpoint,
          distance / this.pinch.distance,
        );
        this.announceZoom();
        return;
      }
    }
    const gesture = this.gesture;
    if (event.pointerId !== gesture?.pointer) return;
    const x = point.x - gesture.start.x;
    const y = point.y - gesture.start.y;
    if (!gesture.moved && Math.hypot(x, y) < 3) return;
    gesture.moved = true;
    if (gesture.kind === 'pan') {
      this.autoFit = false;
      this.view = { ...gesture.view, x: gesture.view.x + x, y: gesture.view.y + y };
    } else if (gesture.kind === 'move' && this.editable) {
      this.autoFit = false;
      this.layoutDirty = true;
      this.draft = snap({
        x: gesture.node.x + x / this.view.scale,
        y: gesture.node.y + y / this.view.scale,
      });
    } else if (gesture.kind === 'connect') {
      this.connection = {
        point: pointInWorld(point, this.view),
        target: this.connectionTarget(event, gesture.node.id),
      };
      this.updatePreview();
    }
  };

  private onPointerUp = (event: PointerEvent) => {
    if (this.pinch && this.touches.has(event.pointerId)) {
      this.cancelGesture();
      return;
    }
    const gesture = this.gesture;
    if (event.pointerId !== gesture?.pointer) return;
    const draft = this.draft;
    const target =
      gesture.kind === 'connect' ? this.connectionTarget(event, gesture.node.id) : undefined;
    this.cancelGesture();
    if (gesture.kind === 'move') {
      const { id } = gesture.node;
      if (draft) {
        this.selectedEdge = '';
        this.selected = id;
        this.current = id;
        this.proposePosition(gesture.node, draft, this.text('moveLabel', this.moveLabel));
      } else if (!gesture.moved) this.openStep(id);
      this.focusStep(id);
    } else if (gesture.kind === 'connect' && target && gesture.moved) {
      this.selected = gesture.node.id;
      this.focusStep(gesture.node.id);
      this.connect(gesture.node.id, target);
    } else if (gesture.kind === 'edge' && !gesture.moved) {
      this.selected = '';
      this.selectedEdge = gesture.key;
      this.viewport?.focus({ preventScroll: true });
    } else if (gesture.kind === 'pan' && !gesture.moved) this.clearSelection();
  };

  private onPointerCancel = (event: PointerEvent) => {
    if (event.pointerId === this.gesture?.pointer || this.touches.has(event.pointerId)) {
      this.cancelGesture();
    }
  };

  private cancelGesture() {
    const pointers = this.touches.size ? [...this.touches.keys()] : [this.gesture?.pointer];
    this.gesture = undefined;
    this.pinch = undefined;
    this.touches.clear();
    for (const pointer of pointers) {
      if (pointer !== undefined && this.viewport?.hasPointerCapture(pointer)) {
        this.viewport.releasePointerCapture(pointer);
      }
    }
    this.clearDraft();
  }

  private clearDraft() {
    if (this.draft) this.layoutDirty = true;
    this.draft = undefined;
    this.connection = undefined;
    this.preview = '';
  }

  private propose(
    nodes: readonly KiWorkflowNodeData[],
    edges: readonly KiWorkflowEdge[],
    action: string,
    focus?: string,
    select?: string,
  ) {
    if (!this.editable) return;
    const graph = {
      nodes: nodes.map((node) => ({ ...node })),
      edges: edges.map((edge) => ({ ...edge })),
    };
    this.pending.set(graphRevision(graph), {
      revision: this.revision,
      focus,
      select,
      message: this.text('updatedLabel', this.updatedLabel).replace('{action}', action),
    });
    this.change.emit(graph);
  }

  private proposePosition(node: KiWorkflowNodeData, point: Point, label: string) {
    if (node.x === point.x && node.y === point.y) return;
    this.propose(
      this.graph.nodes.map((item) => (item.id === node.id ? { ...item, ...point } : item)),
      this.graph.edges,
      label,
    );
  }

  private moveStep(
    node: KiWorkflowNodeData,
    direction: Point,
    label = this.text('moveLabel', this.moveLabel),
  ) {
    this.proposePosition(
      node,
      { x: node.x + direction.x * GRID, y: node.y + direction.y * GRID },
      label,
    );
  }

  private addStep = () => {
    const { nodes, edges } = this.graph;
    const selected = nodes.find(({ id }) => id === this.selected);
    let number = 1;
    while (nodes.some(({ id }) => id === `step${String(number)}`)) number++;
    const id = `step${String(number)}`;
    const centre = pointInWorld(
      {
        x: (this.viewport?.clientWidth ?? 0) / 2,
        y: (this.viewport?.clientHeight ?? 0) / 2,
      },
      this.view,
    );
    const location = snap(
      selected
        ? { x: selected.x + NODE_INTERVAL * (this.rtl ? -1 : 1), y: selected.y }
        : { x: centre.x - NODE_INTERVAL / 2, y: centre.y - GRID * 2 },
    );
    for (
      let attempt = 0;
      attempt < nodes.length &&
      nodes.some(
        (item) =>
          Math.abs(item.x - location.x) < NODE_INTERVAL - GRID &&
          Math.abs(item.y - location.y) < NODE_INTERVAL / 2,
      );
      attempt++
    ) {
      location.y += NODE_INTERVAL / 2;
    }
    const node = {
      id,
      type: this.text('newStepType', this.newStepType),
      title: this.text('newStepLabel', this.newStepLabel).replace('{number}', String(number)),
      ...location,
    };
    this.propose(
      [...nodes, node],
      selected ? [...edges, { from: selected.id, to: id }] : edges,
      this.text('addLabel', this.addLabel),
      id,
      id,
    );
  };

  private canConnect(from: string, to: string) {
    return from !== to && !this.outgoing.get(from)?.some((edge) => edge.to === to);
  }

  private connect(from: string, to: string) {
    if (!this.canConnect(from, to)) return;
    this.propose(
      this.graph.nodes,
      [...this.graph.edges, { from, to }],
      this.text('connectLabel', this.connectLabel),
    );
  }

  private deleteStep(id: string) {
    const { nodes, edges } = this.graph;
    const index = nodes.findIndex((node) => node.id === id);
    if (index < 0) return;
    const next = nodes[index + 1] ?? nodes[index - 1];
    this.propose(
      nodes.filter((node) => node.id !== id),
      edges.filter(({ from, to }) => from !== id && to !== id),
      this.text('deleteStepLabel', this.deleteStepLabel),
      next?.id ?? '',
    );
  }

  private deleteConnection(key: string) {
    this.propose(
      this.graph.nodes,
      this.graph.edges.filter((edge) => edgeKey(edge) !== key),
      this.text('deleteConnectionLabel', this.deleteConnectionLabel),
    );
  }

  private deleteSelected = () => {
    if (this.selectedEdge) this.deleteConnection(this.selectedEdge);
    else if (this.selected) this.deleteStep(this.selected);
  };

  private directionActions(): [Direction, string][] {
    return [
      ['ArrowLeft', this.text('moveLeftLabel', this.moveLeftLabel)],
      ['ArrowRight', this.text('moveRightLabel', this.moveRightLabel)],
      ['ArrowUp', this.text('moveUpLabel', this.moveUpLabel)],
      ['ArrowDown', this.text('moveDownLabel', this.moveDownLabel)],
    ];
  }

  private chooseAction = (event: CustomEvent<KiMenuSelectDetail>) => {
    event.stopPropagation();
    const { value } = event.detail;
    if (value === 'add') this.addStep();
    else if (value === 'delete') this.deleteSelected();
    else {
      const node = this.graph.nodes.find(({ id }) => id === this.selected);
      if (!node) return;
      const separator = value.indexOf(':');
      const action = value.slice(0, separator);
      const target = value.slice(separator + 1);
      const direction = this.directionActions().find(([key]) => key === target);
      if (action === 'move' && direction)
        this.moveStep(node, DIRECTIONS[direction[0]], direction[1]);
      if (action === 'connect' && this.graph.nodes.some(({ id }) => id === target))
        this.connect(node.id, target);
      if (action === 'disconnect') this.deleteConnection(edgeKey({ from: node.id, to: target }));
    }
  };

  private status(node: KiWorkflowNodeData) {
    return workflowStatus(node.status, node.statusText, {
      done: this.text('doneLabel', this.doneLabel),
      running: this.text('runningLabel', this.runningLabel),
      waiting: this.text('waitingLabel', this.waitingLabel),
      failed: this.text('failedLabel', this.failedLabel),
    });
  }

  private toggleView = () => {
    this.listView = !this.listView;
  };

  private renderGraph() {
    this.renderedView = this.view;
    const { x, y, scale } = this.renderedView;
    const gridSize = `calc(var(--ki-workflow-grid-gap) * ${String(scale)})`;
    return (
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- The named canvas region handles keyboard panning and pointer gestures.
      <div
        key="canvas"
        part="canvas"
        class="viewport"
        role="region"
        aria-label={this.text('label', this.label)}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Pan and zoom are available when the canvas region has focus.
        tabIndex={0}
        ref={(element) => {
          this.viewport = element;
        }}
        style={{
          backgroundSize: `${gridSize} ${gridSize}`,
          backgroundPosition: `${String(x)}px ${String(y)}px`,
        }}
        onKeyDown={this.onCanvasKey}
        onPointerDown={this.onPointerDown}
        onPointerMove={this.onPointerMove}
        onPointerUp={this.onPointerUp}
        onPointerCancel={this.onPointerCancel}
        onLostPointerCapture={this.onPointerCancel}
      >
        {!this.graph.nodes.length && (
          <p class="empty">{this.text('emptyLabel', this.emptyLabel)}</p>
        )}
        <span
          class="direction-probe"
          aria-hidden="true"
          ref={(element) => {
            this.directionProbe = element;
          }}
        />
        <div
          class="world"
          ref={(element) => {
            this.world = element;
          }}
          style={{ transform: `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})` }}
        >
          <svg aria-hidden="true" class="edges" width="1" height="1">
            {this.drawn.map(({ key, edge, path }) => (
              <g key={key}>
                <path
                  part="connection"
                  d={path}
                  data-state={edge.state}
                  data-selected={key === this.selectedEdge ? '' : undefined}
                />
                {this.editable && <path class="edge-hit" d={path} data-edge={key} />}
              </g>
            ))}
            {this.preview && <path class="edge-preview" d={this.preview} />}
          </svg>
          {this.drawn.map(
            ({ key, edge, midpoint }) =>
              edge.label && (
                <span
                  part="connection-label"
                  key={key}
                  style={{
                    transform: `translate(${String(midpoint.x)}px, ${String(midpoint.y)}px) translate(-50%, -50%)`,
                  }}
                >
                  <bdi>{edge.label}</bdi>
                </span>
              ),
          )}
          {this.graph.nodes.map((node) => {
            const dragging =
              this.draft && this.gesture?.kind === 'move' && this.gesture.node.id === node.id;
            const point = dragging ? (this.draft ?? node) : node;
            const selected = this.selected === node.id;
            return (
              // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Step groups use roving focus and support keyboard activation and edits.
              <div
                part="step"
                key={node.id}
                class="step"
                data-step={node.id}
                data-dragging={dragging ? '' : undefined}
                data-target={this.connection?.target === node.id ? '' : undefined}
                style={{ transform: `translate(${String(point.x)}px, ${String(point.y)}px)` }}
                role="group"
                aria-label={[node.type, node.title, this.status(node)].filter(Boolean).join(', ')}
                aria-current={selected ? 'true' : undefined}
                tabIndex={this.current === node.id ? 0 : -1}
                onFocus={(event) => {
                  this.current = node.id;
                  this.reveal(event.currentTarget as HTMLElement);
                }}
                onBlur={endKeyboardPress}
                onKeyUp={releaseKeyboardPress}
                onKeyDown={(event) => {
                  this.onStepKey(event, node);
                }}
                onClick={(event) => {
                  if (!event.detail) this.openStep(node.id);
                }}
              >
                {h('ki-workflow-node', {
                  heading: node.title,
                  type: node.type,
                  iconName: node.icon,
                  status: node.status,
                  statusText: this.status(node),
                  doneLabel: this.text('doneLabel', this.doneLabel),
                  runningLabel: this.text('runningLabel', this.runningLabel),
                  waitingLabel: this.text('waitingLabel', this.waitingLabel),
                  failedLabel: this.text('failedLabel', this.failedLabel),
                  selected,
                  'data-editable': this.editable ? '' : undefined,
                  'aria-hidden': 'true',
                  exportparts:
                    'card: step-card, input-port, output-port, type: step-type, heading: step-heading, status: step-status',
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  private renderList() {
    return (
      <div key="list" class="list">
        {!this.graph.nodes.length && (
          <p class="empty">{this.text('emptyLabel', this.emptyLabel)}</p>
        )}
        <ol part="list" aria-label={this.text('label', this.label)}>
          {this.graph.nodes.map((node) => {
            const outgoing = this.outgoing.get(node.id);
            return (
              <li key={node.id}>
                <button
                  type="button"
                  class="list-step"
                  tabIndex={0}
                  data-step={node.id}
                  aria-current={this.selected === node.id ? 'true' : undefined}
                  onClick={() => {
                    this.openStep(node.id);
                  }}
                  onBlur={endKeyboardPress}
                  onKeyUp={releaseKeyboardPress}
                  onKeyDown={(event) => {
                    startKeyboardPress(event);
                    if (
                      this.editable &&
                      (event.key === 'Delete' || (event.shiftKey && event.key in DIRECTIONS))
                    ) {
                      this.onStepKey(event, node);
                    }
                  }}
                >
                  {this.selected === node.id && (
                    <span class="selection-marker" aria-hidden="true" />
                  )}
                  <bdi>{node.title}</bdi>
                </button>
                <span class="list-detail">
                  {[node.type, this.status(node)].filter(Boolean).join(' · ')}
                </span>
                {outgoing && (
                  <ul aria-label={this.text('connectionsLabel', this.connectionsLabel)}>
                    {outgoing.map((edge) => (
                      <li key={edgeKey(edge)}>
                        {[
                          this.titles.get(edge.to),
                          edge.label,
                          edge.state === 'active'
                            ? this.text('activeLabel', this.activeLabel)
                            : edge.state === 'done'
                              ? this.text('doneLabel', this.doneLabel)
                              : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  private renderEditor() {
    const selected = this.graph.nodes.find(({ id }) => id === this.selected);
    const deleteLabel = this.selectedEdge
      ? this.text('deleteConnectionLabel', this.deleteConnectionLabel)
      : this.text('deleteStepLabel', this.deleteStepLabel);
    const targets = selected ? this.graph.nodes.filter(({ id }) => id !== selected.id) : [];
    const free = selected ? targets.filter(({ id }) => this.canConnect(selected.id, id)) : [];
    const linked = selected ? targets.filter(({ id }) => !this.canConnect(selected.id, id)) : [];
    return (
      <div
        part="edit-controls"
        class="controls"
        role="group"
        aria-label={this.text('editControlsLabel', this.editControlsLabel)}
      >
        <ki-button size="sm" variant="quaternary" type="button" onClick={this.addStep}>
          <ki-icon slot="start" name="plus" />
          {this.text('addLabel', this.addLabel)}
        </ki-button>
        {this.toolButton(
          EDIT_ANCHOR,
          'ellipsis-vertical',
          this.text('actionsLabel', this.actionsLabel),
          'sm',
        )}
        <ki-menu anchor={EDIT_ANCHOR} onKi-select={this.chooseAction}>
          <ki-menu-item value="add">{this.text('addLabel', this.addLabel)}</ki-menu-item>
          {selected && (
            <ki-menu-group label={this.text('moveLabel', this.moveLabel)}>
              {this.directionActions().map(([key, label]) => (
                <ki-menu-item value={`move:${key}`} key={key}>
                  {label}
                </ki-menu-item>
              ))}
            </ki-menu-group>
          )}
          {free.length > 0 && (
            <ki-menu-group label={this.text('connectLabel', this.connectLabel)}>
              {free.map(({ id, title }) => (
                <ki-menu-item value={`connect:${id}`} key={id}>
                  {title}
                </ki-menu-item>
              ))}
            </ki-menu-group>
          )}
          {linked.length > 0 && (
            <ki-menu-group label={this.text('disconnectLabel', this.disconnectLabel)}>
              {linked.map(({ id, title }) => (
                <ki-menu-item value={`disconnect:${id}`} key={id}>
                  {title}
                </ki-menu-item>
              ))}
            </ki-menu-group>
          )}
          {(selected !== undefined || this.selectedEdge !== '') && (
            <ki-menu-item value="delete">{deleteLabel}</ki-menu-item>
          )}
        </ki-menu>
        {this.toolButton(
          'delete-step',
          'trash-2',
          deleteLabel,
          'sm',
          this.deleteSelected,
          !selected && !this.selectedEdge,
        )}
      </div>
    );
  }

  private toolButton(
    id: string,
    icon: string,
    label: string,
    size: 'xs' | 'sm',
    onClick?: () => void,
    disabled = false,
  ) {
    return (
      <ki-tooltip key={id} label={label}>
        <ki-icon-button
          id={id}
          size={size}
          variant="quaternary"
          label={label}
          disabled={disabled}
          {...(onClick && { onClick })}
        >
          <ki-icon name={icon} />
        </ki-icon-button>
      </ki-tooltip>
    );
  }

  render() {
    return (
      <div class="frame">
        <div class="sources" hidden>
          <slot />
        </div>
        <div class="actions">
          <slot name="action" />
          {this.editable && this.renderEditor()}
        </div>
        {this.listView ? this.renderList() : this.renderGraph()}
        <div class="view">
          <div
            part="view-controls"
            class="controls"
            role="group"
            aria-label={this.text('viewControlsLabel', this.viewControlsLabel)}
          >
            {!this.listView && [
              this.toolButton(
                'zoom-in',
                'zoom-in',
                this.text('zoomInLabel', this.zoomInLabel),
                'xs',
                () => {
                  this.zoom(1.25);
                },
              ),
              this.toolButton(
                'zoom-out',
                'zoom-out',
                this.text('zoomOutLabel', this.zoomOutLabel),
                'xs',
                () => {
                  this.zoom(0.8);
                },
              ),
              this.toolButton(
                'fit-view',
                'maximize-2',
                this.text('fitLabel', this.fitLabel),
                'xs',
                this.fit,
              ),
            ]}
            {this.toolButton(
              'toggle-view',
              this.listView ? 'maximize-2' : 'list',
              this.listView
                ? this.text('canvasLabel', this.canvasLabel)
                : this.text('listLabel', this.listLabel),
              'xs',
              this.toggleView,
            )}
          </div>
        </div>
        <span class="announcement" role="status">
          <span key={this.announcement.id}>{this.announcement.text}</span>
        </span>
      </div>
    );
  }
}
