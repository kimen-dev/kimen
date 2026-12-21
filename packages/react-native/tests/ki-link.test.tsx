// @native:ki-link
// @spec:070-ki-link
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Linking, Pressable, Text } from 'react-native';
import { KiLink } from '@kimen/react-native/ki-link';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/x';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens } from '@kimen/react-native/theme/onmars/ki-link';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialLink } from '@kimen/react-native/theme/material3/ki-link';
import { hosts, renderThemed, styles, themed } from './support.js';

const options = { groups: [tokens, icon], scheme: 'light' as const };
const label = 'Catalog contract';
const link = (name = label) => screen.getByRole('link', { name });

it('S1 S4 S6 exposes inline inherited text as a link and routes a fragment through the app', async () => {
  const onNavigate = jest.fn();
  await renderThemed(
    <Text style={{ fontSize: 24, fontWeight: '700' }}>
      Read{' '}
      <KiLink inline href="#catalog">
        {label}
      </KiLink>{' '}
      first.
    </Text>,
    { ...options, onNavigate },
  );
  expect(styles(link())).toMatchObject({ textDecorationLine: 'underline', fontWeight: undefined });
  expect(styles(link()).fontSize).toBeUndefined();
  await fireEvent.press(link());
  expect(onNavigate).toHaveBeenCalledWith('#catalog');
});

it('S3 S7 S9 S12 gives a standalone link a touch target, themed hover and keyboard focus feedback', async () => {
  const onNavigate = jest.fn();
  const view = await renderThemed(
    <KiLink href="/catalog" underline="hover">
      {label}
    </KiLink>,
    {
      ...options,
      onNavigate,
      tokens: {
        'ki-link-hover-fg': '#445566',
        'ki-link-neutral-hover-fg': '#665544',
        'ki-link-font-weight': 700,
      },
    },
  );
  expect(styles(link())).toMatchObject({ minWidth: 44, minHeight: 44 });
  const text = () => screen.getByText(label);
  expect(styles(text()).textDecorationLine).toBe('underline');
  await fireEvent(link(), 'hoverIn');
  expect(styles(text())).toMatchObject({
    color: '#445566',
    fontWeight: 700,
    textDecorationLine: 'underline',
  });
  await fireEvent(link(), 'hoverOut');
  expect(styles(text()).textDecorationLine).toBe('none');
  await fireEvent(link(), 'focus');
  expect(styles(link()).outlineWidth).toBeGreaterThan(0);
  await fireEvent.press(link());
  expect(onNavigate).toHaveBeenCalledTimes(1);
  await view.rerender(
    themed(
      <KiLink href="/catalog" variant="neutral" underline="hover">
        {label}
      </KiLink>,
      {
        ...options,
        tokens: { 'ki-link-neutral-hover-fg': '#665544', 'ki-link-font-weight': 600 },
      },
    ),
  );
  await fireEvent(link(), 'hoverIn');
  expect(styles(text())).toMatchObject({ color: '#665544', fontWeight: 600 });
});

it('S5 S11 shows the trailing glyph before the external marker and takes the app hint', async () => {
  await renderThemed(
    <KiLink
      href="https://example.test"
      external
      externalLabel="Opens the browser"
      end={<KiIcon name="x" />}
      underline="hover"
    >
      Source
    </KiLink>,
    options,
  );
  expect(link('Source').props.accessibilityHint).toBe('Opens the browser');
  expect(hosts('RNSVGSvgView')).toHaveLength(2);
  const paths = hosts('RNSVGPath');
  expect(paths[0]?.props.d).not.toBe('M15 3h6v6');
  expect(paths[2]?.props.d).toBe('M15 3h6v6');
  expect(screen.queryByRole('image')).toBeNull();
});

it('S8 changes primary and neutral ink with the selected theme', async () => {
  const links = (
    <Text>
      <KiLink inline href="/a">
        Primary
      </KiLink>
      <KiLink inline href="/b" variant="neutral">
        Neutral
      </KiLink>
    </Text>
  );
  const view = await renderThemed(links, options);
  expect(styles(link('Primary')).color).toBe(tokens.select({})['ki-link-fg']);
  await view.rerender(themed(links, { theme: material, groups: [materialLink], scheme: 'dark' }));
  expect(styles(link('Primary')).color).toBe(materialLink.select({ scheme: 'dark' })['ki-link-fg']);
  expect(styles(link('Neutral')).color).toBe(
    materialLink.select({ scheme: 'dark' })['ki-link-neutral-fg'],
  );
});

it('S10 shares the route scheme policy and still reports ordinary activation', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('Unavailable'));
  const onNavigate = jest.fn();
  const onClick = jest.fn();
  const display = (href?: string) => (
    <KiLink href={href} onClick={onClick}>
      {label}
    </KiLink>
  );
  const view = await renderThemed(display('HTTPS://example.test'), { ...options, onNavigate });
  await fireEvent.press(link());
  expect(open).toHaveBeenCalledWith('https://example.test');
  expect(onNavigate).not.toHaveBeenCalled();
  for (const href of ['javascript:ignored', '//example.test', 'myapp://private']) {
    await view.rerender(themed(display(href), { ...options, onNavigate }));
    await fireEvent.press(link());
  }
  expect(open).toHaveBeenCalledTimes(1);
  expect(onClick).toHaveBeenCalledTimes(4);
  expect(onNavigate).not.toHaveBeenCalled();
  await view.rerender(themed(display(), options));
  expect(screen.queryByRole('link')).toBeNull();
});

it('S14 S15 S16 S17 S18 gives the authored link sole ownership of content, focus, theme and route', async () => {
  const onNavigate = jest.fn();
  const onClick = jest.fn();
  const settings = { ...options, onNavigate };
  const specimen = (authored: boolean) => (
    <>
      <KiLink href="/reference" variant="neutral">
        Reference
      </KiLink>
      <KiLink href="/fallback" onClick={onClick}>
        {authored ? (
          <KiLink href="/authored" variant="neutral">
            {label}
          </KiLink>
        ) : (
          'Fallback'
        )}
      </KiLink>
    </>
  );
  const view = await renderThemed(specimen(true), settings);
  expect(screen.getAllByRole('link')).toEqual([link('Reference'), link()]);
  expect(link()).toHaveProp('focusable', true);
  await fireEvent(link(), 'focus');
  expect(styles(link()).outlineWidth).toBeGreaterThan(0);
  expect(styles(screen.getByText(label)).color).toBe(styles(screen.getByText('Reference')).color);
  await fireEvent.press(link());
  expect(onNavigate.mock.calls).toEqual([['/authored']]);
  expect(onClick).not.toHaveBeenCalled();
  await view.rerender(themed(specimen(false), settings));
  expect(screen.queryByRole('link', { name: label })).toBeNull();
  await fireEvent.press(link('Fallback'));
  expect(onNavigate.mock.calls).toEqual([['/authored'], ['/fallback']]);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it('S14 S15 S16 preserves a native Pressable link owned by the app router', async () => {
  const route = jest.fn();
  const fallback = jest.fn();
  await renderThemed(
    <KiLink href="/fallback" onClick={fallback}>
      <Pressable accessibilityRole="link" accessibilityLabel="Account" focusable onPress={route} />
    </KiLink>,
    options,
  );
  expect(screen.getAllByRole('link')).toEqual([link('Account')]);
  expect(link('Account')).toHaveProp('focusable', true);
  await fireEvent.press(link('Account'));
  expect(route).toHaveBeenCalledTimes(1);
  expect(fallback).not.toHaveBeenCalled();
});

it('S7 S9 S12 paints a held standalone link and honors reduced motion', async () => {
  const route = jest.fn();
  const view = await renderThemed(
    <KiLink href="/catalog" underline="hover">
      {label}
    </KiLink>,
    { ...options, onNavigate: route },
  );
  const rest = styles(link()).backgroundColor;
  await fireEvent(link(), 'pressIn');
  expect(styles(link()).backgroundColor).not.toBe(rest);
  expect(styles(link()).transform).toEqual([{ scale: 0.98 }]);
  expect(route).not.toHaveBeenCalled();
  await fireEvent(link(), 'pressOut');
  expect(styles(link()).backgroundColor).toBe(rest);
  await view.rerender(
    themed(<KiLink href="/catalog">{label}</KiLink>, {
      ...options,
      theme: (settings) => onmars({ ...settings, reducedMotion: true }),
    }),
  );
  await fireEvent(link(), 'pressIn');
  expect(styles(link()).transform).toBeUndefined();
  expect(styles(link()).backgroundColor).not.toBe(rest);
});

it('S6 S11 S12 uses scaled standalone UI metrics and leaves inline inheritance intact', async () => {
  const view = await renderThemed(
    <KiLink href="/catalog" external>
      {label}
    </KiLink>,
    {
      ...options,
      tokens: { 'ki-typography-size-body': 26, 'ki-typography-line-height-body-1': 48 },
    },
  );
  expect(styles(screen.getByText(label))).toMatchObject({
    fontSize: 26,
    lineHeight: 48,
    fontWeight: 500,
  });
  expect(screen.getByText(label).props.allowFontScaling).toBe(true);
  await view.rerender(
    themed(
      <Text>
        <KiLink inline href="/catalog">
          {label}
        </KiLink>
      </Text>,
      options,
    ),
  );
  expect(styles(link()).fontSize).toBeUndefined();
});
