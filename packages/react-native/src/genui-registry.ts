import type { ComponentType } from 'react';
import type { CatalogEntry } from '../../catalog/src/validate.js';
import type { NativeComponentTag } from './generated/theme-types.js';

// Canonical views register themselves so the core can verify identity without importing them.
export const canonicalGenUiViews = new WeakMap<ComponentType<never>, NativeComponentTag>();

/** Native targets for the complete catalog vocabulary of an app-owned tag. */
export interface GenUiConsumerMapping {
  /** The entry object from the validated catalog offered to this surface. */
  readonly catalogEntry: CatalogEntry;
  /** Catalog prop names to native prop names. */
  readonly props: Readonly<Record<string, string>>;
  /** Catalog slot names to React node props. Use an empty key for the default slot. */
  readonly slots: Readonly<Record<string, string>>;
  /** Declared event names to native callbacks that receive the event detail directly. */
  readonly events: Readonly<Record<string, string>>;
}

/** The native view and the token groups it needs from the active provider. */
export interface GenUiRegistration {
  readonly component: ComponentType<never>;
  readonly themeGroups: readonly NativeComponentTag[];
  /** Explicit mapping for app-owned tags. Kimen entries use their generated mapping. */
  readonly consumer?: GenUiConsumerMapping;
}

/** Native catalog views explicitly offered by a host surface. */
export type GenUiRegistry = Readonly<Partial<Record<string, GenUiRegistration>>>;

/** Snapshot stream configuration without changing a catalog entry's identity. */
export function snapshotRegistry(registry: GenUiRegistry): GenUiRegistry {
  return Object.fromEntries(
    Object.entries(registry).map(([tag, registration]) => {
      if (!registration) return [tag, registration];
      const { consumer, themeGroups } = registration;
      const groups: unknown = themeGroups;
      return [
        tag,
        {
          ...registration,
          themeGroups: Array.isArray(groups) ? themeGroups.slice() : themeGroups,
          ...(consumer && {
            consumer: {
              ...consumer,
              props: copyTargets(consumer.props),
              slots: copyTargets(consumer.slots),
              events: copyTargets(consumer.events),
            },
          }),
        },
      ];
    }),
  );
}

function copyTargets(targets: Readonly<Record<string, string>>) {
  const value: unknown = targets;
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? { ...targets }
    : targets;
}
