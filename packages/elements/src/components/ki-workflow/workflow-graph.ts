import type { KiWorkflowNodeStatus } from '../ki-workflow-node/workflow-node-status';
import type { Point } from './workflow-geometry';

export interface KiWorkflowNodeData extends Point {
  id: string;
  type: string;
  title: string;
  status?: KiWorkflowNodeStatus;
  statusText?: string;
  icon?: string;
}

export interface KiWorkflowEdge {
  from: string;
  to: string;
  label?: string;
  state?: 'done' | 'active';
}

export interface KiWorkflowChangeDetail {
  nodes: readonly KiWorkflowNodeData[];
  edges: readonly KiWorkflowEdge[];
}

export function validNodes(nodes: readonly KiWorkflowNodeData[]): KiWorkflowNodeData[] {
  const seen = new Set<string>();
  return nodes.filter((node) => {
    if (!node.id || seen.has(node.id) || !Number.isFinite(node.x) || !Number.isFinite(node.y)) {
      return false;
    }
    seen.add(node.id);
    return true;
  });
}

export function readEdges(text: string): KiWorkflowEdge[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null) return [];
    const edge = entry as { from?: unknown; to?: unknown; label?: unknown; state?: unknown };
    if (typeof edge.from !== 'string' || typeof edge.to !== 'string') return [];
    return [
      {
        from: edge.from,
        to: edge.to,
        ...(typeof edge.label === 'string' ? { label: edge.label } : {}),
        ...(edge.state === 'active' || edge.state === 'done' ? { state: edge.state } : {}),
      },
    ];
  });
}

export function validEdges(
  edges: readonly KiWorkflowEdge[],
  nodes: readonly KiWorkflowNodeData[],
): KiWorkflowEdge[] {
  const ids = new Set(nodes.map(({ id }) => id));
  const seen = new Set<string>();
  return edges.filter((edge) => {
    if (edge.from === edge.to || !ids.has(edge.from) || !ids.has(edge.to)) return false;
    const key = edgeKey(edge);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function edgeKey(edge: KiWorkflowEdge): string {
  return JSON.stringify([edge.from, edge.to]);
}
