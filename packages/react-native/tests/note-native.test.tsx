// @spec:279-react-native-display-content
import { execFileSync } from 'node:child_process';
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Text, View } from 'react-native';
import Svg from 'react-native-svg';

import { KiNote } from '@kimen/react-native/ki-note';
import { tokens } from '@kimen/react-native/theme/onmars/ki-note';

import { first, hosts, renderThemed, styles, svgHost, themed } from './support.js';

const content = 'Changes take effect tomorrow';
const viewport = { width: 220, height: 640, scale: 2, fontScale: 1 };

type Host = ReturnType<typeof screen.getByText>;

function hostPath(root: Host, leaf: Host): Host[] {
  const path = [leaf];
  for (let parent = leaf.parent; parent !== root; parent = parent.parent) {
    if (!parent) throw new Error('The measured content must belong to the layout root');
    path.push(parent);
  }
  path.push(root);
  return path.reverse();
}

function renderedLayout(root: Host, glyph: Host, message: Host): string {
  const glyphPath = hostPath(root, glyph);
  const textPath = hostPath(root, message);
  const split = textPath.findIndex((host, index) => host !== glyphPath[index]);
  // The note contains both branches, and its body is the child on the text branch.
  const note = textPath[split - 1];
  const body = textPath[split];
  if (!note || !body || body === message) throw new Error('The note must have a body wrapper');

  const kinds = new Map([
    [note, 'note'],
    [body, 'body'],
    [glyph, 'glyph'],
    [message, 'text'],
  ]);
  const measuredHosts = new Set([...glyphPath, ...textPath]);
  const rows: string[] = [];

  function add(node: Host, parent: number): void {
    const kind = kinds.get(node) ?? 'view';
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
    for (const child of node.children) {
      if (typeof child !== 'string' && measuredHosts.has(child)) add(child, index);
    }
  }

  add(root, -1);
  return rows.join('\n');
}

function measure(probe: string, fontScale: number) {
  const message = screen.getByText(content);
  const root = first(hosts('View'));
  const typography = styles(message);
  const args = [
    content,
    viewport.width,
    Number(typography.fontSize) * fontScale,
    Number(typography.lineHeight) * fontScale,
  ];
  const [note, body, glyph, text] = execFileSync(probe, args.map(String), {
    encoding: 'utf8',
    input: renderedLayout(root, svgHost(), message),
  })
    .trim()
    .split('\n')
    .map((row) => {
      const [left = NaN, top = NaN, right = NaN, bottom = NaN] = row.split(' ').map(Number);
      return { left, top, right, bottom };
    });
  if (!note || !body || !glyph || !text)
    throw new Error('Yoga must report all four measured bounds');
  return { note, body, glyph, text };
}

function expectWithinNote({ note, body, glyph, text }: ReturnType<typeof measure>) {
  expect(note.left).toBeGreaterThanOrEqual(0);
  expect(note.right).toBeLessThanOrEqual(viewport.width);
  for (const bounds of [body, glyph, text]) {
    expect(bounds.left).toBeGreaterThanOrEqual(note.left);
    expect(bounds.right).toBeLessThanOrEqual(note.right);
    expect(bounds.top).toBeGreaterThanOrEqual(note.top);
    expect(bounds.bottom).toBeLessThanOrEqual(note.bottom);
  }
  expect(Math.max(text.left, glyph.left)).toBeGreaterThan(Math.min(text.right, glyph.right));
}

const probe = process.env.KIMEN_NOTE_YOGA;
const unavailable =
  process.env.KIMEN_NOTE_YOGA_UNAVAILABLE ?? 'run the native package test target to build Yoga';
const overflowTest = 'S7 rejects a rendered body with a minimum width larger than the note';
const narrowTextTest = 'S7 rejects an overflowing body even when its text fits';

it('S7 serializes shared host ancestors once when the note has a rendered parent', async () => {
  await renderThemed(
    <View testID="note-parent" style={{ maxWidth: 160 }}>
      <KiNote>{content}</KiNote>
    </View>,
    { groups: [tokens] },
  );
  const root = screen.getByTestId('note-parent');
  const glyph = svgHost();
  const message = screen.getByText(content);
  const unique = new Set<Host>();
  for (const leaf of [glyph, message]) {
    for (let host: Host | null = leaf; host; host = host.parent) {
      unique.add(host);
      if (host === root) break;
    }
  }
  const rows = renderedLayout(root, glyph, message).split('\n');
  expect(rows).toHaveLength(unique.size);
  expect(rows.map((row) => row.split(' ')[1])).toEqual([
    'view',
    'note',
    'view',
    'glyph',
    'body',
    'text',
  ]);
});

if (!probe) {
  it.skip(`S7 measures note reflow at 200 percent (${unavailable})`, () => undefined);
  it.skip(`${overflowTest} (${unavailable})`, () => undefined);
  it.skip(`${narrowTextTest} (${unavailable})`, () => undefined);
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
    expect(scaled.text.bottom - scaled.text.top).toBeGreaterThan(
      normal.text.bottom - normal.text.top,
    );
    expect(scaled.note.bottom - scaled.note.top).toBeGreaterThan(
      normal.note.bottom - normal.note.top,
    );
    expectWithinNote(normal);
    expectWithinNote(scaled);
    jest.replaceProperty(I18nManager, 'isRTL', true);
    await view.rerender(themed(note, settings));
    const rtl = measure(probe, 2);
    expectWithinNote(rtl);
    expect(rtl.glyph.right).toBe(viewport.width - scaled.glyph.left);
    expect(rtl.text.left).toBe(viewport.width - scaled.text.right);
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
    expect(layout.text.right).toBeGreaterThan(viewport.width);
    expect(() => {
      expectWithinNote(layout);
    }).toThrow('toBeLessThan');

    await view.rerender(
      themed(<View style={{ width: '100%', maxWidth: 160 }}>{withBody(170)}</View>, settings),
    );
    const constrained = measure(probe, 2);
    expect(constrained.note.right).toBe(160);
    expect(constrained.text.right).toBeGreaterThan(constrained.note.right);
    expect(constrained.text.right).toBeLessThan(viewport.width);
    expect(() => {
      expectWithinNote(constrained);
    }).toThrow('toBeLessThan');
  });

  it(narrowTextTest, async () => {
    const typography = tokens.select({});
    await renderThemed(
      <View
        style={{
          flexDirection: 'row',
          width: 220,
          gap: typography['ki-note-gap'],
          paddingBlock: typography['ki-note-padding-block'],
        }}
      >
        <Svg width={16} height={16} />
        <View style={{ minWidth: 280 }}>
          <Text
            style={{
              width: 100,
              fontSize: typography['ki-note-font-size'],
              lineHeight: typography['ki-note-line-height'],
            }}
          >
            {content}
          </Text>
        </View>
      </View>,
      { groups: [tokens] },
    );
    const layout = measure(probe, 2);
    expect(layout.note.right - layout.note.left).toBe(220);
    expect(layout.body.right - layout.body.left).toBe(280);
    expect(layout.text.right - layout.text.left).toBe(100);
    expect(layout.text.right).toBeLessThanOrEqual(layout.note.right);
    expect(() => {
      expectWithinNote(layout);
    }).toThrow('toBeLessThanOrEqual');
  });
}
