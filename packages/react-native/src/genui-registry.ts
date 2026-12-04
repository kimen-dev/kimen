import type { ComponentType } from 'react';
import type { NativeComponentTag } from './generated/theme-types.js';

/** The native view and the token groups it needs from the active provider. */
export interface GenUiRegistration {
  readonly component: ComponentType<never>;
  readonly themeGroups: readonly NativeComponentTag[];
}

/** Kimen native catalog views explicitly offered by a host surface. */
export type GenUiRegistry = Readonly<Partial<Record<string, GenUiRegistration>>>;
