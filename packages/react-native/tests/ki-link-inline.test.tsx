// @native:ki-link
// @spec:070-ki-link
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Linking, Platform, Text } from 'react-native';
import { KiLink } from '@kimen/react-native/ki-link';
import { tokens } from '@kimen/react-native/theme/onmars/ki-link';
import { announce, first, renderThemed, styles, themed } from './support.js';

// The preset's Text stand-in exposes onPress but never installs Pressability's
// native onClick. Use RN Text so these tests dispatch the native event shape.
jest.unmock('react-native/Libraries/Text/Text');

const options = { groups: [tokens] };

it('S6 S7 S9 keeps placement independent of both underline settings', async () => {
  const placement = (underline: 'always' | 'hover', inText: boolean) =>
    inText ? (
      <Text>
        Read{' '}
        <KiLink href="/go" underline={underline} inline>
          Go
        </KiLink>
        .
      </Text>
    ) : (
      <KiLink href="/go" underline={underline}>
        Go
      </KiLink>
    );
  const view = await renderThemed(placement('always', false), options);
  for (const underline of ['always', 'hover'] as const) {
    await view.rerender(themed(placement(underline, false), options));
    expect(styles(screen.getByRole('link', { name: 'Go' }))).toMatchObject({
      minWidth: 44,
      minHeight: 44,
    });
    await view.rerender(themed(placement(underline, true), options));
    const span = screen.getByText('Go');
    expect(styles(span).minWidth).toBeUndefined();
    expect(styles(span).textDecorationLine).toBe('underline');
    expect(span.props.accessibilityRole).toBe('link');
    await fireEvent(span, 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
    expect(styles(screen.getByText('Go')).textDecorationLine).toBe('underline');
    await fireEvent(span, 'pointerLeave', { nativeEvent: { pointerType: 'mouse' } });
    expect(styles(screen.getByText('Go')).textDecorationLine).toBe(
      underline === 'always' ? 'underline' : 'none',
    );
  }
});

function Strong({ children }: { children: ReactNode }) {
  return <Text style={{ fontWeight: '700' }}>{children}</Text>;
}

const inlineContent = {
  plain: 'Catalog',
  styled: <Text style={{ fontWeight: '700' }}>Catalog</Text>,
  wrapped: <Strong>Catalog</Strong>,
};

async function clickInlineText(kind: keyof typeof inlineContent) {
  const link = first(screen.container.queryAll((node) => node.props.accessibilityRole === 'link'));
  const span =
    kind === 'plain'
      ? link
      : first(screen.container.queryAll((node) => styles(node).fontWeight === '700'));
  const event = { nativeEvent: {}, currentTarget: 17, target: 17, stopPropagation: jest.fn() };
  const atLink = { ...event, currentTarget: span === link ? 17 : 11 };
  await fireEvent(link, 'clickCapture', atLink);
  if (!event.stopPropagation.mock.calls.length && span.props.onClick) {
    await fireEvent(span, 'click', event);
  }
  if (!event.stopPropagation.mock.calls.length && span !== link) {
    await fireEvent(link, 'click', atLink);
  }
}

it.each(['plain', 'styled', 'wrapped'] as const)(
  'S1 S4 activates an Android %s span once',
  async (kind) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const onNavigate = jest.fn();
    const onClick = jest.fn();
    await renderThemed(
      <Text>
        Read{' '}
        <KiLink href="/catalog" inline onClick={onClick}>
          {inlineContent[kind]}
        </KiLink>
        .
      </Text>,
      { ...options, onNavigate },
    );
    await clickInlineText(kind);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith('/catalog');
    expect(onClick).toHaveBeenCalledTimes(1);
  },
);

it('S5 announces an inline iOS handoff through AccessibilityInfo before starting navigation', async () => {
  const spoken = announce();
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined).mockClear();
  await renderThemed(
    <Text>
      See{' '}
      <KiLink href="https://example.test" external externalLabel="Opens the browser" inline>
        Source
      </KiLink>
      .
    </Text>,
    options,
  );
  expect(spoken).not.toHaveBeenCalled();
  await fireEvent(screen.getByText('Source'), 'click', {
    currentTarget: 17,
    target: 17,
    nativeEvent: {},
  });
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Opens the browser', { queue: true });
  expect(open).toHaveBeenCalledTimes(1);
  expect(first(spoken.mock.invocationCallOrder)).toBeLessThan(first(open.mock.invocationCallOrder));
});

it.each([
  { href: 'tel:555', routed: [] },
  { href: '/catalog', routed: [['/catalog']] },
])('S5 activates $href without announcing a system handoff', async ({ href, routed }) => {
  const spoken = announce();
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined).mockClear();
  const onNavigate = jest.fn();
  const onClick = jest.fn();
  await renderThemed(
    <Text>
      <KiLink href={href} external externalLabel="Opens the browser" inline onClick={onClick}>
        Catalog
      </KiLink>
    </Text>,
    { ...options, onNavigate },
  );
  await clickInlineText('plain');
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(onNavigate.mock.calls).toEqual(routed);
  expect(open).not.toHaveBeenCalled();
  expect(spoken).not.toHaveBeenCalled();
});
