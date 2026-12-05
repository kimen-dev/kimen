import { Children } from 'react';
import type { ReactNode } from 'react';
import type { Fiber, TestInstance } from 'test-renderer';
import { expect } from '@jest/globals';
import { components } from '../generated/registry';
import type { FixtureNode } from '../src/model';

type Props = Readonly<Record<string, unknown>>;

function equals(actual: unknown, expected: unknown) {
  try {
    expect(actual).toEqual(expected);
    return true;
  } catch {
    return false;
  }
}

function* descendants(fiber: Fiber | null): IterableIterator<Fiber> {
  for (let node = fiber; node; node = node.sibling) {
    yield node;
    yield* descendants(node.child);
  }
}

const compoundMembers: Readonly<Record<string, readonly string[]>> = {
  'ki-accordion': ['ki-details'],
  'ki-button-group': ['ki-button', 'ki-icon-button', 'ki-menu', 'ki-tooltip'],
  'ki-checkbox-group': ['ki-checkbox'],
  'ki-chip-group': ['ki-chip'],
  'ki-form': ['ki-input'],
  'ki-menu': ['ki-menu-group', 'ki-menu-item'],
  'ki-menu-group': ['ki-menu-item'],
  'ki-radio-group': ['ki-radio'],
  'ki-segmented-control': ['ki-segment'],
  'ki-stepper': ['ki-step'],
  'ki-tabs': ['ki-tab', 'ki-tab-panel'],
  'ki-wizard': ['ki-wizard-step'],
};

function inspectProps(fixture: FixtureNode, actual: Props, violations: string[], location: string) {
  for (const [name, value] of Object.entries(fixture.props)) {
    if (fixture.tag === 'ki-image' && name === 'src' && value === 'metro-asset:hills') continue; // Metro resolves this asset reference at launch.
    if (!equals(actual[name], value))
      violations.push(`identity: ${location}.${name} differs from its authored value`);
  }
  const memberTags = compoundMembers[fixture.tag];
  if (!memberTags) return;
  const members = fixture.children.filter(
    (child): child is FixtureNode => typeof child !== 'string' && memberTags.includes(child.tag),
  );
  const children = Children.toArray(actual['children'] as ReactNode).filter(
    (child) =>
      typeof child === 'object' &&
      'type' in child &&
      memberTags.some((tag) => child.type === components[tag as keyof typeof components]),
  );
  if (children.length !== members.length)
    violations.push(
      `identity: ${location} must retain all ${members.length} direct native members`,
    );
  for (const [index, member] of members.entries()) {
    const child = children[index];
    const expected = components[member.tag as keyof typeof components];
    if (!child || typeof child !== 'object' || !('type' in child) || child.type !== expected) {
      violations.push(`identity: ${location} member ${index + 1} must be a direct ${member.tag}`);
      continue;
    }
    inspectProps(
      member,
      child.props as Props,
      violations,
      `${location}/${index + 1} ${member.tag}`,
    );
  }
}

export function inspectFixtureIdentity(
  example: TestInstance,
  fixture: FixtureNode,
  violations: string[],
) {
  const component = components[fixture.tag as keyof typeof components];
  const mounted = [...descendants(example.unstable_fiber?.child ?? null)].find(
    (fiber) => fiber.type === component,
  );
  if (!mounted) {
    violations.push(`identity: missing ${fixture.tag}`);
    return;
  }
  inspectProps(fixture, mounted.memoizedProps as Props, violations, fixture.tag);
}
