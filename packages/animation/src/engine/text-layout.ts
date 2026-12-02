import type { TextMetrics } from './metrics.js';

// The MCP binary enables collection in its Node SVG build.
// eslint-disable-next-line @typescript-eslint/no-inferrable-types -- The alternate build supplies true.
export const captureTextLayout: boolean = false;

/** The standalone SVG sink can observe resolved slots while Stage draws them. */
export interface TextLayout {
  readonly node: SVGElement;
  readonly slot: 'text' | 'label' | 'note' | 'number';
  readonly sourcePath?: string | undefined;
  readonly text: string;
  readonly lines: readonly string[];
  readonly width: number;
  readonly height: number;
  readonly maxLines: number;
  readonly measure: (text: string) => TextMetrics;
  readonly bounded?: boolean;
}

export type TextLayoutSvg = SVGSVGElement & {
  observeTextLayout?: (layout: TextLayout) => void;
};
