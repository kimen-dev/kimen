import { describe, expect, it } from 'vitest';
import { advancedCharts } from './chart-example';
import { hitTest } from './chart-layout';
import { prepareChart, type ChartInputs } from './chart-model';
import { drawPlot, plotContext } from './chart-plot';
import { isSvgNode, type SvgChild, type SvgNode } from './chart-svg';
import type { ChartDatum } from './chart-types';

function descendants(child: SvgChild): SvgNode[] {
  if (isSvgNode(child)) return [child, ...child.children.flatMap(descendants)];
  return Array.isArray(child) ? child.flatMap(descendants) : [];
}

function draw(input: ChartInputs, rows: readonly ChartDatum[], highlight?: string) {
  const model = prepareChart(rows, input, new Map(), 'Other');
  if (!model) throw new Error('Expected chart data');
  const context = plotContext(model, 320, 222, false, model.x, model.y, 'en-US');
  const plot = drawPlot(
    context,
    { type: input.type, highlight },
    model.x,
    model.y,
    -1,
    undefined,
    model,
  );
  if (!plot) throw new Error('Expected chart plot');
  return { ...plot, nodes: descendants(plot.marks) };
}

describe('advanced chart review regressions', () => {
  it('draws and preserves a pointer target for the short populated final histogram bin', () => {
    const plot = draw(
      {
        type: 'histogram',
        x: { field: 'value', type: 'quantitative' },
        domain: [0, 1],
        binWidth: 0.333,
      },
      [{ value: 1 }],
    );
    const bar = plot.nodes.filter(({ attributes }) => attributes.class === 'bar').at(-1);
    expect(bar?.attributes.d).toMatch(/^M.+Z$/);
    expect(
      plot.nodes.find(({ tag, attributes }) => tag === 'rect' && attributes['data-target'] === 3)
        ?.attributes.width,
    ).toBeGreaterThanOrEqual(24);
    const target = plot.targets.at(-1);
    if (!target?.box) throw new Error('Expected a final bin target');
    expect(hitTest(plot.targets, target.point[0], target.point[1] + 1, false)).toBe(3);
  });

  it('keeps unit-spaced boundaries at one million distinct in histogram target titles', () => {
    const plot = draw(
      {
        type: 'histogram',
        x: { field: 'value', type: 'quantitative' },
        domain: [1000000, 1000002],
        binWidth: 1,
      },
      [{ value: 1000000 }, { value: 1000002 }],
    );
    expect(plot.targets.map(({ title }) => title)).toEqual([
      '1,000,000–1,000,001',
      '1,000,001–1,000,002',
    ]);
  });

  it('paints both visible 99/1 Sankey bands above every enlarged hit stroke', () => {
    const { nodes, links } = advancedCharts.sankey;
    const plot = draw(
      {
        type: 'sankey',
        nodes,
        links: links.map((link, index) => ({ ...link, value: index === 0 ? 99 : 1 })),
      },
      [],
    );
    expect(
      plot.nodes
        .map(({ attributes }) => attributes.class)
        .filter((name) => name === 'flow' || name === 'flow-hit'),
    ).toEqual(['flow-hit', 'flow-hit', 'flow', 'flow']);
  });

  it('marks the highlighted Sankey route and uses chart ink for neutral band boundaries', () => {
    const plot = draw({ type: 'sankey', ...advancedCharts.sankey }, [], 'Escalated');
    expect(
      plot.nodes.find(({ attributes }) => attributes.class === 'flow')?.attributes.stroke,
    ).toBe('var(--ki-chart-fg)');
    const route = plot.nodes.find(({ attributes }) => attributes.class === 'flow-route');
    expect(route?.attributes.d).toMatch(/^M.+C/);
  });

  it('fits a line value above every bar on the shared combo scale', () => {
    const {
      data: { rows },
      ...input
    } = advancedCharts.combo;
    const plot = draw(
      { ...input, type: 'combo' },
      rows.map((row) => (row.period === 'Tue' ? { ...row, average: 75 } : row)),
    );
    const line = plot.nodes.find(({ attributes }) => attributes.class === 'line');
    const start = /^M[^,]+,([^L]+)/.exec(String(line?.attributes.d));
    expect(Number(start?.[1])).toBeGreaterThan(0);
  });

  it('preserves explicit radar order when the same named dataset arrives in reverse order', () => {
    const {
      data: { rows },
      ...input
    } = advancedCharts.radar;
    const axes = ['Reasoning', 'Coding', 'Tool use', 'Retrieval', 'Writing'];
    const plot = draw({ ...input, type: 'radar', ...{ axes } }, [...rows].reverse());
    expect(plot.targets.map(({ title }) => title)).toEqual(axes);
  });
});

describe('native chart target geometry S13', () => {
  it('extends the point radius to a 44-unit target and still chooses the nearest point', () => {
    const targets = [
      { point: [50, 50] as [number, number], title: 'First', values: [] },
      { point: [60, 50] as [number, number], title: 'Second', values: [] },
    ];
    expect(hitTest(targets, 50, 70, false)).toBe(-1);
    expect(hitTest(targets, 50, 70, false, 44)).toBe(0);
    expect(hitTest(targets, 80, 50, false, 44)).toBe(1);
  });

  it('extends donut annulus activation to 44 units while retaining angular order', () => {
    const targets = [
      {
        point: [120, 100] as [number, number],
        title: 'First',
        values: [],
        arc: {
          center: [100, 100] as [number, number],
          inner: 32,
          outer: 50,
          start: 0,
          end: Math.PI,
        },
      },
      {
        point: [80, 100] as [number, number],
        title: 'Second',
        values: [],
        arc: {
          center: [100, 100] as [number, number],
          inner: 32,
          outer: 50,
          start: Math.PI,
          end: 2 * Math.PI,
        },
      },
    ];
    expect(hitTest(targets, 160, 100, false)).toBe(-1);
    expect(hitTest(targets, 160, 100, false, 44)).toBe(0);
    expect(hitTest(targets, 40, 100, false, 44)).toBe(1);
  });
});

describe('S9 localized horizontal bar ticks', () => {
  it.each([false, true])(
    'widens narrow plots and reserves the end tick in direction RTL=%s',
    (rtl) => {
      const input = {
        type: 'bar',
        x: { field: 'period', type: 'nominal' },
        y: { field: 'value', type: 'quantitative', format: { notation: 'standard' } },
      } as const;
      const model = prepareChart([{ period: 'Monday', value: 3000 }], input, new Map(), 'Other');
      if (!model) throw new Error('Expected chart data');
      const context = plotContext(model, 128, 200, rtl, model.x, model.y, 'de-DE');
      const plot = drawPlot(
        context,
        { type: 'bar', orientation: 'horizontal' },
        model.x,
        model.y,
        -1,
        undefined,
        model,
      );
      if (!plot?.width) throw new Error('Expected widened plot');
      expect(plot.width).toBeGreaterThan(128);
      const end = descendants(plot.grid).find(
        (node) => node.tag === 'text' && node.children.includes('3.000'),
      );
      expect(end).toBeDefined();
      const coordinate = Number(end?.attributes.x);
      expect(rtl ? coordinate : plot.width - coordinate).toBeGreaterThanOrEqual(17.5);
    },
  );
});
