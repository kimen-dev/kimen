import { type DisclosureState } from '#kimen-shared/disclosure-state';
import { createContext } from 'react';

interface DisclosureGroupValue {
  readonly members: Map<string, DisclosureState>;
  readonly memberKey: string;
  readonly exclusive: boolean;
  readonly reconciling: boolean;
}

export const DisclosureGroup = createContext<DisclosureGroupValue | null>(null);

const namesByScope = new WeakMap<object, Map<string, Set<DisclosureState>>>();

export function namedDisclosures(
  scope: object,
  name: string | undefined,
): ReadonlySet<DisclosureState> | undefined {
  return name ? namesByScope.get(scope)?.get(name) : undefined;
}

export function registerNamedDisclosure(
  scope: object,
  name: string | undefined,
  member: DisclosureState,
): (() => void) | undefined {
  if (!name) return undefined;
  let names = namesByScope.get(scope);
  if (!names) {
    names = new Map();
    namesByScope.set(scope, names);
  }
  let members = names.get(name);
  if (!members) {
    members = new Set();
    names.set(name, members);
  }
  members.add(member);
  return () => {
    members.delete(member);
    if (!members.size) names.delete(name);
  };
}
