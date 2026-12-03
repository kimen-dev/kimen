import type { ValidationIssue } from '../validate.js';
import type { BlockContext } from './definition.js';
import { blocks } from './registered.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Only visits node positions of an already snapshotted document. The ordinary parser checks the result. */
export function expandBlocks(
  data: unknown,
  page: boolean,
  rootPath: string,
  requireIds: boolean,
  resolveSource: BlockContext['resolveSource'],
  closedTree = false,
): { data: unknown; issues: ValidationIssue[]; expanded: boolean } {
  const issues: ValidationIssue[] = [];
  if (!isRecord(data)) return { data, expanded: false, issues };
  let blockCount = 0;
  const fail = (
    path: string,
    message: string,
    code: ValidationIssue['code'] = 'malformed-spec',
  ) => {
    issues.push({ code, message, path });
  };

  function expandNode(value: unknown, path: string, pageRoot: boolean): unknown {
    if (!isRecord(value) || issues.length > 0) return value;
    if (Object.hasOwn(value, 'block')) {
      if (closedTree) {
        fail(
          `${path}.block`,
          'a closed tree only accepts literal catalog nodes',
          'block-not-allowed',
        );
        return value;
      }
      const id = value['block'];
      const entry = typeof id === 'string' ? blocks.get(id) : undefined;
      if (entry === undefined) {
        fail(`${path}.block`, 'Unknown page pattern');
        return value;
      }
      blockCount += 1;
      if (blockCount > 32) {
        fail(path, 'A UI spec can expand at most 32 page patterns', 'size-budget');
        return value;
      }
      const authored = value['id'];
      if (authored === undefined && requireIds) {
        fail(`${path}.id`, 'A block on a live surface needs a stable id');
        return value;
      }
      const rootId = typeof authored === 'string' ? authored : undefined;
      const result = entry.parse(value, {
        id: rootId,
        namespace: rootId ?? `b${String(blockCount)}`,
        page: pageRoot,
        resolveSource,
      });
      if (result.issues !== undefined) {
        for (const issue of result.issues) {
          fail([path, ...issue.path.map(String)].join('.'), issue.message);
        }
      } else if (result.error !== undefined) {
        fail(path, result.error);
      }
      return result.node ?? value;
    }
    const slots = value['slots'];
    if (!isRecord(slots)) return value;
    let changed: Record<string, unknown> | undefined;
    for (const [name, list] of Object.entries(slots)) {
      if (!Array.isArray(list)) continue;
      const children = list as unknown[];
      let replacement: unknown[] | undefined;
      children.forEach((child, index) => {
        const node = expandNode(child, `${path}.slots.${name}[${String(index)}]`, false);
        if (node !== child) {
          replacement ??= [...children];
          replacement[index] = node;
        }
      });
      if (replacement !== undefined) {
        changed ??= { ...slots };
        changed[name] = replacement;
      }
    }
    return changed === undefined ? value : { ...value, slots: changed };
  }

  if (Object.hasOwn(data, 'block')) {
    const { actions, ...root } = data;
    const expanded = expandNode(root, 'spec', page);
    return {
      data: { ...(Object.hasOwn(data, 'actions') ? { actions } : {}), root: expanded, version: 1 },
      expanded: blockCount > 0,
      issues,
    };
  }
  const root = expandNode(data['root'], rootPath, page);
  return { data: blockCount === 0 ? data : { ...data, root }, expanded: blockCount > 0, issues };
}
