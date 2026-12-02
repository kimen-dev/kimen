import { Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { expect, it } from 'vitest';

import nativeLint from './native-lint.mjs';

const lint = (source) =>
  new Linter().verify(source, {
    languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { native: nativeLint },
    rules: { 'native/styles': 'error', 'native/visible-text': 'error' },
  });

it('flags physical direction in styles, including aliased style objects and JSX arrays', () => {
  const messages = lint(`
    const item = { marginLeft: gap };
    const screen = <View style={[item, { borderRightWidth: width, end: offset }]} />;
    const css = StyleSheet.create({ header: { paddingRight: gap } });
  `);
  expect(messages.map((message) => message.messageId)).toEqual([
    'direction',
    'direction',
    'direction',
  ]);
});

it('flags hardcoded visual values and permits theme values and layout keywords', () => {
  const messages = lint(`
    const styles = StyleSheet.create({
      card: { color: '#fff', fontSize: token, fontFamily: 'Roboto', fontWeight: '700',
        marginStart: -3, borderRadius: enabled ? shape : 12, flexDirection: 'row' },
    });
    const animated = Animated.timing(value, { duration: 200, easing: ease });
    const fill = <Path fill="red" strokeWidth={2} />;
    const palette = <View style={{ color: theme.ink, fontSize: textSize, display: 'flex' }} />;
  `);
  expect(messages).toHaveLength(8);
  expect(messages.every((message) => message.messageId === 'visual')).toBe(true);
});

it('flags literal JSX content and accessible labels', () => {
  const messages = lint(`
    const bad = <Text accessibilityLabel="Edit">Hello{'world'}{visible ? label : 'No'}</Text>;
    const good = <Text accessibilityHint={hint}>{label}</Text>;
  `);
  expect(messages.map((message) => message.messageId)).toEqual(['text', 'text', 'text', 'text']);
});

it('follows style factories and local aliases that hide CSS keys or literal values', () => {
  const messages = lint(`
    const color = '#fff';
    const ink = color;
    function makeStyles() { return { paddingLeft: spacing, borderRadius: 2, color: ink }; }
    const compose = () => makeStyles();
    const screen = <View style={compose()} />;
  `);
  expect(messages.map((message) => message.messageId)).toEqual(['direction', 'visual', 'visual']);
});

it('inspects Pressable callback returns and permits a token-backed callback', () => {
  const messages = lint(`
    const screen = <Pressable style={({ pressed }) => ({
      paddingLeft: space, borderRadius: 2, opacity: pressed ? 0.5 : 1,
    })} />;
    const alternate = <Pressable style={({ pressed }) => {
      if (pressed) return { paddingRight: space };
      return { opacity: tokens.restOpacity };
    }} />;
    const valid = <Pressable style={({ pressed }) => ({
      paddingStart: space, opacity: pressed ? tokens.activeOpacity : tokens.restOpacity,
    })} />;
  `);
  expect(messages.map((message) => message.messageId)).toEqual([
    'direction',
    'visual',
    'visual',
    'direction',
  ]);
});
