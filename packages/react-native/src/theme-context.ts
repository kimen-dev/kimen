import { createContext, use } from 'react';
import type {
  NativeComponentTag,
  NativeComponentTokens,
  NativeTheme,
  NativeThemeIdentity,
  NativeTokenGroup,
  NativeTokens,
} from './generated/theme-types.js';

export interface KimenTheme extends NativeTheme<NativeThemeIdentity> {
  readonly direction: 'ltr' | 'rtl';
  readonly tokens: NativeTheme['tokens'] & Partial<NativeComponentTokens>;
}

export interface NativeSafeAreaInsets {
  readonly top: number;
  readonly bottom: number;
  readonly start: number;
  readonly end: number;
}

export interface DisclosureLabels {
  readonly expand: string;
  readonly collapse: string;
  readonly expanded: string;
  readonly collapsed: string;
}

interface Context {
  readonly value: KimenTheme;
  readonly scope: object;
  readonly groups: ReadonlyMap<NativeComponentTag, NativeTokenGroup<NativeThemeIdentity>>;
  readonly safeAreaInsets?: NativeSafeAreaInsets | undefined;
  readonly disclosureLabels: DisclosureLabels;
  readonly route?: ((href: string) => void) | undefined;
}

export const Theme = createContext<Context | null>(null);

export function useThemeContext(): Context {
  const context = use(Theme);
  if (!context) throw new Error('Kimen native components require KimenThemeProvider.');
  return context;
}

export function useComponentTheme(
  ...required: NativeComponentTag[]
): KimenTheme & { tokens: NativeTokens } {
  const context = useThemeContext();
  for (const component of required) {
    if (!context.groups.has(component))
      throw new Error(`Missing ${context.value.theme} theme tokens for ${component}`);
  }
  return context.value as KimenTheme & { tokens: NativeTokens };
}
