import { jest } from '@jest/globals';
import type {
  NativeComponentTag,
  NativeThemeIdentity,
  NativeThemeName,
  NativeThemeSource,
  NativeTokenGroup,
} from '@kimen/react-native/theme';

const { exports } = jest.requireActual<{ exports: Record<string, unknown> }>('../package.json');

export const nativeThemeNames = Object.keys(exports)
  .filter((entry) => /^\.\/theme\/[a-z0-9-]+$/u.test(entry))
  .map((entry) => entry.slice('./theme/'.length) as NativeThemeName);

export const themeSelector = (name: NativeThemeName): NativeThemeSource =>
  jest.requireActual<{ selectNativeTheme: NativeThemeSource }>(`@kimen/react-native/theme/${name}`)
    .selectNativeTheme;

export function themeGroups(
  identity: NativeThemeIdentity,
  ...tags: NativeComponentTag[]
): NativeTokenGroup[] {
  const name = nativeThemeNames.find((builtIn) => builtIn === identity);
  if (!name) return [];
  return tags.map(
    (tag) =>
      jest.requireActual<{ tokens: NativeTokenGroup }>(`@kimen/react-native/theme/${name}/${tag}`)
        .tokens,
  );
}

export const themeProfiles = nativeThemeNames.flatMap((name) =>
  (['light', 'dark'] as const).flatMap((scheme) =>
    [false, true].map((increasedContrast) => ({ name, scheme, increasedContrast })),
  ),
);
