export type ConsumerThemeScheme = 'light' | 'dark';
export type ConsumerThemeDensity = 'default' | 'compact' | 'touch';
export type ConsumerThemeMode = 'default' | 'reduced-transparency' | 'contrast-more';
export type ConsumerThemeProfile =
  `${ConsumerThemeScheme}/${ConsumerThemeDensity}/${ConsumerThemeMode}`;

export type ConsumerTokenValue =
  | string
  | number
  | boolean
  | null
  | readonly ConsumerTokenValue[]
  | { readonly [name: string]: ConsumerTokenValue };

/** A resolved pre-projection DTCG token. Types may be absent from legacy public tokens. */
export interface CompiledThemeToken {
  readonly type: string | null;
  readonly value: ConsumerTokenValue;
}

/** Platform-neutral theme data emitted by config version 1. */
export interface CompiledConsumerTheme {
  readonly version: 1;
  readonly name: string;
  readonly profiles: Readonly<
    Record<ConsumerThemeProfile, Readonly<Record<string, CompiledThemeToken>>>
  >;
}

/** Validate a JSON config and its DTCG inputs, then write CSS and compiled theme data. */
export function buildTheme(configFile: string): Promise<CompiledConsumerTheme>;
