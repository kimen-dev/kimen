// @native:ki-link
// @spec:070-ki-link
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking, Platform, Text } from 'react-native';
import { KiLink } from '@kimen/react-native/ki-link';
import { tokens } from '@kimen/react-native/theme/onmars/ki-link';
import { first, renderThemed, styles, themed } from './support.js';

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

it('S1 S4 activates the targeted Android span once for plain and styled content', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const onNavigate = jest.fn();
  const onClick = jest.fn();
  const paragraph = (styled: boolean) => (
    <Text>
      Read{' '}
      <KiLink href="/catalog" inline onClick={onClick}>
        {styled ? <Text style={{ fontWeight: '700' }}>Catalog</Text> : 'Catalog'}
      </KiLink>
      .
    </Text>
  );
  const props = { ...options, onNavigate };
  const view = await renderThemed(paragraph(false), props);
  for (const styled of [false, true]) {
    await view.rerender(themed(paragraph(styled), props));
    const span = styled
      ? first(screen.container.queryAll((node) => styles(node).fontWeight === '700'))
      : screen.getByText('Catalog');
    const event = { nativeEvent: {}, currentTarget: 17, target: 17, stopPropagation: jest.fn() };
    expect(span.props.onClick).toEqual(expect.any(Function));
    await fireEvent(span, 'click', event);
    if (styled) {
      const ancestor = first(
        screen.container.queryAll(
          (node) => node.props.accessibilityRole === 'link' && node !== span,
        ),
      );
      await fireEvent(ancestor, 'click', { ...event, currentTarget: 11 });
      expect(event.stopPropagation).toHaveBeenCalledTimes(1);
    }
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith('/catalog');
    expect(onClick).toHaveBeenCalledTimes(1);
    onNavigate.mockClear();
    onClick.mockClear();
  }
});

it('S5 announces an inline iOS handoff through AccessibilityInfo before starting navigation', async () => {
  const announce = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions')
    .mockImplementation(() => undefined);
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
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
  expect(announce).not.toHaveBeenCalled();
  await fireEvent(screen.getByText('Source'), 'click', {
    currentTarget: 17,
    target: 17,
    nativeEvent: {},
  });
  expect(announce).toHaveBeenCalledTimes(1);
  expect(announce).toHaveBeenCalledWith('Opens the browser', { queue: true });
  expect(open).toHaveBeenCalledTimes(1);
  expect(first(announce.mock.invocationCallOrder)).toBeLessThan(
    first(open.mock.invocationCallOrder),
  );
});
