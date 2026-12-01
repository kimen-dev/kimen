import * as z from 'zod/mini';

import type { UiSpecNode } from '../validate.js';
import { actionName, type BlockContext, childId, node, text } from './definition.js';

export const intent = z.strictObject({ label: text, action: actionName });
export const reference = z.string().check(z.regex(/^[a-zA-Z][a-zA-Z0-9._-]{0,63}$/u));
export const source = z.strictObject({ source: reference });
export const cell = z.union([
  z.string().check(z.maxLength(300)),
  z.number(),
  z.boolean(),
  z.null(),
]);

export function part(context: BlockContext, name: string, value: UiSpecNode): UiSpecNode {
  return { ...value, id: childId(context, name) };
}

export function header(
  context: BlockContext,
  title: string,
  description?: string,
  slots?: UiSpecNode['slots'],
): UiSpecNode {
  return part(context, 'page-heading', {
    component: 'ki-page-header',
    props: {
      heading: title,
      'heading-level': context.page ? '1' : '2',
      ...(description && { description }),
    },
    ...(slots && { slots }),
  });
}

/** Read the chart's synchronous host lookup. Other page parts consume the same rows. */
export function hostRows(
  context: BlockContext,
  name: string,
  max: number,
): readonly Readonly<Record<string, unknown>>[] | undefined {
  try {
    const rows = context.resolveSource?.(name);
    if (!Array.isArray(rows)) return undefined;
    const length: unknown = Object.getOwnPropertyDescriptor(rows, 'length')?.value;
    if (typeof length !== 'number' || !Number.isInteger(length) || length < 0 || length > max)
      return undefined;
    const snapshot: Readonly<Record<string, unknown>>[] = [];
    for (let index = 0; index < length; index += 1) {
      const row: unknown = Object.getOwnPropertyDescriptor(rows, String(index))?.value;
      if (row === null || typeof row !== 'object' || Array.isArray(row)) return undefined;
      snapshot.push(row as Readonly<Record<string, unknown>>);
    }
    return snapshot;
  } catch {
    return undefined;
  }
}

export function cellAt(row: Readonly<Record<string, unknown>>, field: string): unknown {
  return Object.getOwnPropertyDescriptor(row, field)?.value;
}

export function unknownSource(name: string): string {
  return `Source "${name}" is missing or has incompatible rows`;
}

export function prompt(context: BlockContext, data: z.output<typeof promptSlot>): UiSpecNode {
  return part(context, 'prompt', {
    ...node('ki-prompt-input', [], { label: data.label, placeholder: data.placeholder }),
    action: { 'ki-submit': data.action },
  });
}

export const promptSlot = z.strictObject({ ...intent.shape, placeholder: text });
