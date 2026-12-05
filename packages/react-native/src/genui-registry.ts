import type { ComponentType } from 'react';
import type { NativeComponentTag } from './generated/theme-types.js';

// Canonical views register themselves so the core can verify identity without importing them.
export const canonicalGenUiViews = new WeakMap<ComponentType<never>, NativeComponentTag>();
