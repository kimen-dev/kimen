import type { CompiledConsumerTheme } from '@kimen/tokens/build-theme';
import type {
  NativeConsumerThemeId,
  NativeTheme,
  NativeThemeOptions,
  NativeTokenGroup,
} from './types/react-native/src/theme.js';

export type {
  NativeConsumerThemeId,
  NativeThemeIdentity,
  NativeThemeName,
  NativeThemeOptions,
  NativeThemeSource,
  NativeTokenGroup,
} from './types/react-native/src/generated/theme-types.js';

export type NativeConsumerThemeSource = (
  options?: NativeThemeOptions,
) => NativeTheme & { readonly identity: NativeConsumerThemeId };

export interface NativeConsumerTokenGroup extends NativeTokenGroup {
  readonly identity: NativeConsumerThemeId;
}

export interface NativeConsumerTheme {
  readonly theme: NativeConsumerThemeSource;
  readonly groups: readonly NativeConsumerTokenGroup[];
}

/** Project version 1 token profiles for native use during the application build. */
export function createNativeTheme(compiled: CompiledConsumerTheme): NativeConsumerTheme;

/** Serialize the native selector and individual token groups as importable files. */
export function nativeThemeModules(compiled: CompiledConsumerTheme): ReadonlyMap<string, string>;
