import { KimenThemeProvider } from '@kimen/react-native/theme';
import type {
  NativeThemeSource,
  NativeTokenGroup,
  NativeTypography,
} from '@kimen/react-native/theme';
import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { textMetricNames } from '../generated/registry';
import type { Appearance, ThemeEntry } from './model';

// Native themes expose semantic sizes and line heights alongside component
// typography. Relative em tokens retain their multiplier. Scale the stepper
// breakpoint by the same preview factor so it responds as it would at OS scale.
const textMetrics = new Set([...textMetricNames, 'ki-stepper-compact-breakpoint']);

function scaledTokens<T extends object>(tokens: T, factor: number): T {
  return Object.fromEntries(
    Object.entries(tokens).map(([key, value]) => [
      key,
      typeof value === 'number' && textMetrics.has(key) ? value * factor : value,
    ]),
  ) as T;
}

export function Presentation({
  theme,
  settings,
  children,
}: {
  readonly theme: ThemeEntry;
  readonly settings: Appearance;
  readonly children: ReactNode;
}) {
  const { fontScale } = useWindowDimensions();
  const factor = settings.largeText ? 2 / fontScale : 1;
  const groups = useMemo<readonly NativeTokenGroup[]>(
    () =>
      factor === 1
        ? theme.groups
        : theme.groups.map((group) => ({
            ...group,
            select: (options) => scaledTokens(group.select(options), factor),
          })),
    [theme, factor],
  );
  const select = useMemo<NativeThemeSource>(
    () => (options) => {
      const resolved = theme.select({
        ...options,
        reducedMotion: settings.reducedMotion || options?.reducedMotion === true,
        increasedContrast: settings.increasedContrast || options?.increasedContrast === true,
      });
      if (!settings.largeText) return resolved;
      const typography = Object.fromEntries(
        Object.entries(resolved.typography).map(([key, role]) => [
          key,
          { ...role, fontSize: role.fontSize * factor, lineHeight: role.lineHeight * factor },
        ]),
      ) as unknown as NativeTypography;
      return {
        ...resolved,
        typography,
        tokens: scaledTokens(resolved.tokens, factor),
      };
    },
    [theme, settings.increasedContrast, settings.reducedMotion, settings.largeText, factor],
  );
  return (
    <KimenThemeProvider
      theme={select}
      groups={groups}
      scheme={settings.scheme}
      density={settings.density}
    >
      {children}
    </KimenThemeProvider>
  );
}
