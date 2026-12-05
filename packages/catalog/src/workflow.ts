import * as z from 'zod/mini';

import type { UiSpecNode, ValidationIssue } from './validate.js';

const edgesSchema = z.array(
  z.strictObject({
    from: z.string(),
    to: z.string(),
    label: z.optional(z.string()),
    state: z.optional(z.enum(['active', 'done'])),
  }),
);

function parseEdges(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Validates the written value independently of the workflow's eventual children. */
export function checkWorkflowEdges(
  node: UiSpecNode,
  path: string,
  issues: ValidationIssue[],
): z.infer<typeof edgesSchema> | undefined {
  const edges = node.props?.['edges'];
  if (typeof edges !== 'string') return undefined;
  const edgePath = `${path}.props.edges`;
  const parsed = edgesSchema.safeParse(parseEdges(edges));
  if (parsed.success) return parsed.data;
  for (const issue of parsed.error.issues) {
    issues.push({
      code: 'invalid-prop-type',
      message:
        'Edges must be a JSON array with string endpoints, an optional label, and an optional active or done state',
      path: [edgePath, ...issue.path].join('.'),
    });
  }
  return undefined;
}

export function checkWorkflow(node: UiSpecNode, path: string, issues: ValidationIssue[]): void {
  const ids = new Set<string>();
  for (const [index, child] of (node.slots?.[''] ?? []).entries()) {
    const childPath = `${path}.slots.[${String(index)}]`;
    if (typeof child === 'string' || child.component !== 'ki-workflow-node') {
      issues.push({
        code: 'invalid-child',
        message: 'A workflow accepts only workflow steps in its default slot',
        path: childPath,
      });
      continue;
    }
    const id = child.props?.['step-id'];
    if (typeof id !== 'string' || !id.trim()) continue;
    if (ids.has(id)) {
      issues.push({
        code: 'invalid-id',
        message: 'Step IDs must be unique within the workflow',
        path: `${childPath}.props.step-id`,
        value: id,
      });
    }
    ids.add(id);
  }

  const edges = checkWorkflowEdges(node, path, issues);
  if (edges === undefined) return;
  const edgePath = `${path}.props.edges`;

  const seen = new Set<string>();
  for (const [index, { from, to }] of edges.entries()) {
    const key = JSON.stringify([from, to]);
    if (from === to || !ids.has(from) || !ids.has(to) || seen.has(key)) {
      issues.push({
        code: 'invalid-reference',
        message: 'Each edge must uniquely connect two distinct steps in the same workflow',
        path: `${edgePath}[${String(index)}]`,
      });
    }
    seen.add(key);
  }
}
