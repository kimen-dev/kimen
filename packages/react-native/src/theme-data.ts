import type {
  NativeComponentTag,
  NativeSemanticTokens,
  NativeThemeIdentity,
  NativeThemeOptions,
  NativeThemeSource,
  NativeTokenGroup,
  NativeTypography,
} from './generated/theme-types.js';

type Pair = readonly [object, object];
interface ThemeData {
  readonly base: Pair;
  readonly dark: Pair;
  readonly profiles: Readonly<Record<string, Pair>>;
}

function values(data: ThemeData, options: NativeThemeOptions) {
  const scheme = options.scheme ?? options.deviceScheme ?? 'light';
  const density = options.density ?? 'default';
  const increasedContrast = options.increasedContrast ?? false;
  const reducedTransparency = increasedContrast || (options.reducedTransparency ?? false);
  const mode = increasedContrast
    ? 'contrast-more'
    : reducedTransparency
      ? 'reduced-transparency'
      : 'default';
  const layers = [
    data.base,
    scheme === 'dark' ? data.dark : undefined,
    data.profiles[`${scheme}/${density}/default`],
    data.profiles[`${scheme}/default/${mode}`],
    density !== 'default' && mode !== 'default'
      ? data.profiles[`${scheme}/${density}/${mode}`]
      : undefined,
  ].filter((layer): layer is Pair => layer !== undefined);
  const tokens = {};
  const typography = {};
  for (const [layerTokens, layerTypography] of layers) {
    Object.assign(tokens, layerTokens);
    Object.assign(typography, layerTypography);
  }
  return {
    scheme,
    density,
    increasedContrast,
    reducedTransparency,
    tokens: Object.freeze(tokens),
    typography: Object.freeze(typography),
  };
}

export function createTheme<Identity extends NativeThemeIdentity>(
  theme: Identity,
  data: ThemeData,
): NativeThemeSource<Identity> {
  return (options = {}) => {
    const { tokens, typography, ...selection } = values(data, options);
    return {
      theme,
      ...selection,
      reducedMotion: options.reducedMotion ?? false,
      boldText: options.boldText ?? false,
      fontScale: options.fontScale ?? 1,
      tokens: tokens as NativeSemanticTokens,
      typography: typography as NativeTypography,
    };
  };
}

export function createGroup<Identity extends NativeThemeIdentity>(
  theme: Identity,
  component: NativeComponentTag,
  data: ThemeData,
): NativeTokenGroup<Identity> {
  return {
    theme,
    component,
    select: (options) => values(data, options).tokens,
  };
}
