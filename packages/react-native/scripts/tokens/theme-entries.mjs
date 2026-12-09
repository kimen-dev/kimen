import { themeRegistry } from '../../../tokens/style-dictionary.config.mjs';

export function nativeThemeEntries(tags) {
  return Object.keys(themeRegistry).flatMap((theme) => [
    theme,
    ...tags.map((tag) => `${theme}/${tag}`),
  ]);
}

export function nativeThemeExports(tags) {
  return Object.fromEntries(
    nativeThemeEntries(tags).map((entry) => [
      `./theme/${entry}`,
      {
        types: `./dist/types/react-native/src/generated/tokens/${entry}.d.ts`,
        default: `./dist/theme/${entry}.js`,
      },
    ]),
  );
}
