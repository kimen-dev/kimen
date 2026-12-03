// @spec:279-react-native-display-content
import { execFileSync } from 'node:child_process';
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Text, View } from 'react-native';

import { KiNote } from '@kimen/react-native/ki-note';
import { tokens } from '@kimen/react-native/theme/onmars/ki-note';

import { first, hosts, renderThemed, styles, svgHost, themed } from './support.js';

const content = 'Changes take effect tomorrow';
const viewport = { width: 220, height: 640, scale: 2, fontScale: 1 };

type Host = ReturnType<typeof screen.getByText>;

function renderedLayout(note: Host, glyph: Host, message: Host): string {
  const rows: string[] = [];
  function add(node: Host, parent: number, kind: string): number {
    const style = styles(node);
    // The SVG host exposes its rendered intrinsic size separately from style.
    const layout =
      kind === 'glyph'
        ? {
            ...style,
            width: style.width ?? node.props.bbWidth,
            height: style.height ?? node.props.bbHeight,
          }
        : style;
    const fields = Object.entries(layout).flatMap(([name, value]) =>
      typeof value === 'string' || typeof value === 'number'
        ? [`${name} ${JSON.stringify(String(value))}`]
        : [],
    );
    const index = rows.length;
    rows.push([parent, kind, fields.length, ...fields].join(' '));
    return index;
  }

  function addPath(leaf: Host, kind: 'glyph' | 'text'): void {
    const path = [leaf];
    for (let parent = leaf.parent; parent !== note; parent = parent.parent) {
      if (!parent) throw new Error('The measured content must belong to the note');
      path.push(parent);
    }
    let parent = 0;
    for (const host of path.reverse()) parent = add(host, parent, host === leaf ? kind : 'view');
  }

  add(note, -1, 'note');
  addPath(glyph, 'glyph');
  addPath(message, 'text');
  return rows.join('\n');
}

function measure(probe: string, fontScale: number) {
  const message = screen.getByText(content);
  const note = first(hosts('View'));
  const typography = styles(message);
  const args = [
    content,
    viewport.width,
    Number(typography.fontSize) * fontScale,
    Number(typography.lineHeight) * fontScale,
  ];
  const [
    height = NaN,
    noteLeft = NaN,
    noteRight = NaN,
    glyphLeft = NaN,
    glyphRight = NaN,
    textLeft = NaN,
    textRight = NaN,
    textHeight = NaN,
    bottom = NaN,
  ] = execFileSync(probe, args.map(String), {
    encoding: 'utf8',
    input: renderedLayout(note, svgHost(), message),
  })
    .trim()
    .split(/\s+/u)
    .map(Number);
  return {
    height,
    noteLeft,
    noteRight,
    glyphLeft,
    glyphRight,
    textLeft,
    textRight,
    textHeight,
    bottom,
  };
}

function expectWithinNote(layout: ReturnType<typeof measure>) {
  expect(layout.noteLeft).toBeGreaterThanOrEqual(0);
  expect(layout.noteRight).toBeLessThanOrEqual(viewport.width);
  expect(Math.min(layout.glyphLeft, layout.textLeft)).toBeGreaterThanOrEqual(layout.noteLeft);
  expect(Math.max(layout.glyphRight, layout.textRight)).toBeLessThanOrEqual(layout.noteRight);
  expect(Math.max(layout.textLeft, layout.glyphLeft)).toBeGreaterThan(
    Math.min(layout.textRight, layout.glyphRight),
  );
  expect(layout.bottom).toBeLessThan(layout.height);
}

const probe = process.env.KIMEN_NOTE_YOGA;
const unavailable =
  process.env.KIMEN_NOTE_YOGA_UNAVAILABLE ?? 'run the native package test target to build Yoga';
const overflowTest = 'S7 rejects a rendered body with a minimum width larger than the note';

if (!probe) {
  it.skip(`S7 measures note reflow at 200 percent (${unavailable})`, () => undefined);
  it.skip(`${overflowTest} (${unavailable})`, () => undefined);
} else {
  it('S7 measures note reflow at 200 percent while keeping the decorative icon silent', async () => {
    const dimensions = jest.spyOn(Dimensions, 'get').mockReturnValue(viewport);
    const note = <KiNote tone="warning">{content}</KiNote>;
    const settings = { groups: [tokens] };
    const view = await renderThemed(note, settings);
    const normal = measure(probe, 1);

    dimensions.mockReturnValue({ ...viewport, fontScale: 2 });
    await view.rerender(themed(note, settings));
    const message = screen.getByText(content);
    expect(message.props.allowFontScaling).not.toBe(false);
    expect(message.props.numberOfLines).toBeUndefined();
    expect(screen.queryByRole('image')).toBeNull();

    const scaled = measure(probe, 2);
    expect(scaled.textHeight).toBeGreaterThan(normal.textHeight);
    expect(scaled.height).toBeGreaterThan(normal.height);
    expectWithinNote(scaled);
    jest.replaceProperty(I18nManager, 'isRTL', true);
    await view.rerender(themed(note, settings));
    const rtl = measure(probe, 2);
    expectWithinNote(rtl);
    expect(rtl.glyphRight).toBe(viewport.width - scaled.glyphLeft);
    expect(rtl.textLeft).toBe(viewport.width - scaled.textRight);
    process.stdout.write(
      `Yoga note bounds (dp) at 100% and 200%: ${JSON.stringify({ normal, scaled, rtl })}\n`,
    );
  });

  it(overflowTest, async () => {
    const typography = tokens.select({});
    const settings = { groups: [tokens] };
    const withBody = (minWidth: number) => (
      <KiNote>
        <View style={{ minWidth }}>
          <Text
            style={{
              fontSize: typography['ki-note-font-size'],
              lineHeight: typography['ki-note-line-height'],
            }}
          >
            {content}
          </Text>
        </View>
      </KiNote>
    );
    const view = await renderThemed(withBody(280), settings);
    const layout = measure(probe, 2);
    expect(layout.textRight).toBeGreaterThan(viewport.width);
    expect(() => {
      expectWithinNote(layout);
    }).toThrow('toBeLessThan');

    await view.rerender(
      themed(<View style={{ width: '100%', maxWidth: 160 }}>{withBody(170)}</View>, settings),
    );
    const constrained = measure(probe, 2);
    expect(constrained.noteRight).toBe(160);
    expect(constrained.textRight).toBeGreaterThan(constrained.noteRight);
    expect(constrained.textRight).toBeLessThan(viewport.width);
    expect(() => {
      expectWithinNote(constrained);
    }).toThrow('toBeLessThan');
  });
}
