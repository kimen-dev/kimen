export type SceneBox = Pick<DOMRectReadOnly, 'x' | 'y' | 'width' | 'height'>;
export type SceneEdges = readonly [left: number, top: number, right: number, bottom: number];

export function sceneEdges({ x, y, width, height }: SceneBox): SceneEdges {
  return [x, y, x + width, y + height];
}

export function clipCoverage(clip: SceneBox, target: SceneBox): 'closed' | 'partial' | 'open' {
  if (clip.width <= 0 || clip.height <= 0) return 'closed';
  const [left, top, right, bottom] = sceneEdges(target);
  return clip.x > left ||
    clip.y > top ||
    clip.x + clip.width < right ||
    clip.y + clip.height < bottom
    ? 'partial'
    : 'open';
}

export function sceneOpacity(node: Element, boundary: ParentNode): number {
  let opacity = 1;
  for (
    let element: Element | null = node;
    element && element !== boundary;
    element = element.parentElement
  )
    opacity *= Number(getComputedStyle(element).opacity);
  return opacity;
}
