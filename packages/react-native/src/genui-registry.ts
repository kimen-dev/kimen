import type { ComponentType } from 'react';
import type { NativeComponentTag } from './generated/theme-types.js';

// Canonical views register themselves so the core can verify identity without importing them.
export const canonicalGenUiViews = new WeakMap<ComponentType<never>, NativeComponentTag>();

/** The native view and the token groups it needs from the active provider. */
export interface GenUiRegistration {
  readonly component: ComponentType<never>;
  readonly themeGroups: readonly NativeComponentTag[];
}

/** Kimen native catalog views explicitly offered by a host surface. */
export type GenUiRegistry = Readonly<Partial<Record<string, GenUiRegistration>>>;
