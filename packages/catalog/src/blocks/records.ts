import * as z from 'zod/mini';

import { type BlockContext, text } from './definition.js';
import { cell, cellAt, hostRows, reference, source } from './page-parts.js';

export const column = z.strictObject({ key: reference, label: text });
export const recordId = z.string().check(z.regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/u));
const row = z.strictObject({ id: recordId, cells: z.array(cell).check(z.maxLength(10)) });

type RecordsSchema = z.ZodMiniUnion<
  [typeof source, z.ZodMiniObject<{ rows: z.ZodMiniArray<typeof row> }>]
>;

export function records(max: number): RecordsSchema {
  return z.union([source, z.strictObject({ rows: z.array(row).check(z.maxLength(max)) })]);
}

type Cell = z.output<typeof cell>;
interface RecordRow {
  id: string;
  cells: ReadonlyMap<string, Cell>;
}

export function projectRecords(
  context: BlockContext,
  data: z.output<ReturnType<typeof records>>,
  fields: readonly string[],
  max: number,
): RecordRow[] | undefined {
  if (new Set(fields).size !== fields.length) return undefined;
  const rows = 'rows' in data ? data.rows : hostRows(context, data.source, max);
  if (rows === undefined) return undefined;
  const ids = new Set<string>();
  const result: RecordRow[] = [];
  for (const row of rows) {
    const id = recordId.safeParse(cellAt(row, 'id'));
    if (!id.success || ids.has(id.data)) return undefined;
    ids.add(id.data);
    const cells = new Map<string, Cell>();
    const inline = 'rows' in data ? (cellAt(row, 'cells') as readonly Cell[]) : undefined;
    if (inline !== undefined && inline.length !== fields.length) return undefined;
    for (const [index, field] of fields.entries()) {
      const value = cell.safeParse(
        inline === undefined ? (cellAt(row, field) ?? null) : inline[index],
      );
      if (!value.success) return undefined;
      cells.set(field, value.data);
    }
    result.push({ id: id.data, cells });
  }
  return result;
}
