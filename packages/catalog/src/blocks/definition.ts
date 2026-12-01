import * as z from 'zod/mini';

import { NODE_ID_GRAMMAR } from '../identifiers.js';
import type { UiSpecNode } from '../validate.js';
import { useClassicZodDefaults } from '../zod-defaults.js';

useClassicZodDefaults();

export const text = z.string().check(z.maxLength(300), z.regex(/\S/u));
export const actionName = z.string().check(z.maxLength(64), z.regex(/\S/u));
export const key = z.string().check(z.regex(/^[a-z][a-z0-9_-]{0,31}$/u));
export const rootId = z.optional(z.string().check(z.regex(NODE_ID_GRAMMAR)));

export function childId(context: BlockContext, ...keys: string[]): string {
  // Length prefixes distinguish keys containing separators. Keep long paths
  // within the node grammar without depending on array positions.
  const path = [context.namespace, ...keys]
    .map((part) => `${String(part.length)}_${part}`)
    .join('-');
  if (path.length <= 64) return path;
  let hash = 14695981039346656037n;
  for (const char of path)
    hash = BigInt.asUintN(64, (hash ^ BigInt(char.charCodeAt(0))) * 1099511628211n);
  return `${path.slice(0, 47)}-${hash.toString(16).padStart(16, '0')}`;
}

export interface BlockContext {
  readonly page: boolean;
  readonly namespace: string;
  readonly id: string | undefined;
  readonly resolveSource: ((name: string) => unknown) | undefined;
}

type BlockShape = z.ZodMiniType<Record<string, unknown> & { block: string }>;

export interface BlockMetadata<Schema extends BlockShape> {
  readonly description: string;
  readonly whenToUse: string;
  readonly whenNotToUse: string;
  readonly tags: readonly string[];
  readonly icons: readonly string[];
  readonly rules: string;
  readonly example: {
    readonly version: 1;
    readonly actions: readonly string[];
    readonly root: z.output<Schema>;
  };
}

export interface BlockParser<Schema extends BlockShape> {
  readonly schema: Schema;
  parse(
    input: unknown,
    context: BlockContext,
  ): {
    readonly issues?: readonly z.core.$ZodIssue[];
    readonly error?: string;
    readonly node?: UiSpecNode;
  };
}

export function defineBlock<Schema extends BlockShape>(
  schema: Schema,
  expand: (data: z.output<Schema>, context: BlockContext) => UiSpecNode | string,
): BlockParser<Schema> {
  return {
    parse(input, context) {
      const match = schema.safeParse(input);
      if (!match.success) return { issues: match.error.issues };
      const expanded = expand(match.data, context);
      return typeof expanded === 'string' ? { error: expanded } : { node: expanded };
    },
    schema,
  };
}

export function node(
  component: string,
  children: readonly (UiSpecNode | string)[] = [],
  props?: UiSpecNode['props'],
): UiSpecNode {
  return {
    component,
    ...(props === undefined ? {} : { props }),
    ...(children.length === 0 ? {} : { slots: { '': children } }),
  };
}

export function control(
  label: string,
  action: string,
  variant = 'secondary',
  props: UiSpecNode['props'] = {},
): UiSpecNode {
  return {
    ...node('ki-button', [label], { size: 'sm', type: 'button', variant, ...props }),
    action,
  };
}

export function pageTitle(page: boolean, title: string): UiSpecNode {
  return node(page ? 'h1' : 'h2', [title]);
}

export function shell(
  context: BlockContext,
  label: string,
  layout: string,
  children: readonly UiSpecNode[],
): UiSpecNode {
  return {
    ...node(
      context.page ? 'main' : 'section',
      [node('div', children, { 'data-ki-block-layout': 'body' })],
      {
        'aria-label': label,
        'data-ki-block-layout': layout,
      },
    ),
    ...(context.id === undefined ? {} : { id: context.id }),
  };
}
