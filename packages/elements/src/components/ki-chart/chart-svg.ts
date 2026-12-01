type SvgAttribute = string | number | undefined;
export type SvgChild = SvgNode | readonly SvgChild[] | string | number | false | null | undefined;

export interface SvgNode {
  tag: string;
  attributes: Readonly<Record<string, SvgAttribute>>;
  children: readonly SvgChild[];
}

export function svg(
  tag: string,
  attributes: Readonly<Record<string, SvgAttribute>>,
  ...children: SvgChild[]
): SvgNode {
  return { tag, attributes, children };
}

export function isSvgNode(child: SvgChild): child is SvgNode {
  return child !== null && typeof child === 'object' && 'tag' in child;
}
