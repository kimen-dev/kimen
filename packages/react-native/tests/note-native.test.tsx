// @spec:279-react-native-display-content
import { execFileSync } from 'node:child_process';
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { KiNote } from '@kimen/react-native/ki-note';
import { tokens } from '@kimen/react-native/theme/onmars/ki-note';

import { first, hosts, renderThemed, styles, svgHost, themed } from './support.js';

const content = 'Changes take effect tomorrow';
const viewport = { width: 220, height: 640, scale: 2, fontScale: 1 };

function measure(probe: string, fontScale: number) {
  const message = screen.getByText(content);
  const glyph = first(
    hosts('View').filter((node) => node.props.accessibilityElementsHidden === true),
  );
  const note = styles(first(hosts('View')));
  const typography = styles(message);
  const args = [
    content,
    viewport.width,
    note.paddingBlock,
    note.paddingInline,
    note.gap,
    Number(svgHost().props.bbWidth),
    styles(glyph).marginBlockStart,
    typography.fontSize,
    typography.lineHeight,
    fontScale,
  ];
  const [
    height = NaN,
    glyphRight = NaN,
    textLeft = NaN,
    textRight = NaN,
    textHeight = NaN,
    bottom = NaN,
  ] = execFileSync(probe, args.map(String), { encoding: 'utf8' }).trim().split(/\s+/u).map(Number);
  return { height, glyphRight, textLeft, textRight, textHeight, bottom };
}

const probe = process.env.KIMEN_NOTE_YOGA;
const unavailable =
  process.env.KIMEN_NOTE_YOGA_UNAVAILABLE ?? 'run the native package test target to build Yoga';

if (!probe) {
  it.skip(`S7 measures note reflow at 200 percent (${unavailable})`, () => undefined);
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
    expect(scaled.textLeft).toBeGreaterThan(scaled.glyphRight);
    expect(scaled.textRight).toBeLessThan(viewport.width);
    expect(scaled.bottom).toBeLessThan(scaled.height);
    process.stdout.write(
      `Yoga note bounds (dp) at 100% and 200%: ${JSON.stringify({ normal, scaled })}\n`,
    );
  });
}
