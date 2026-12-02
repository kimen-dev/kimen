/** Observe a scene's effective SVG paint in compositing order. */
export function scenePaintRecords(
  svg: SVGSVGElement,
  partAttribute?: string,
  coordinateSpace?: 'viewport' | 'screen',
): readonly unknown[];
