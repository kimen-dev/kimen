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
  const actual = mounted.memoizedProps as Props;
  for (const [name, value] of Object.entries(fixture.props)) {
    if (fixture.tag === 'ki-image' && name === 'src' && value === 'metro-asset:hills') continue; // Metro resolves this asset reference at launch.
    if (!equals(actual[name], value))
      violations.push(`identity: ${fixture.tag}.${name} differs from its authored value`);
  }
  if (fixture.tag === 'ki-accordion') {
    const members = fixture.children.filter((child) => typeof child !== 'string');
    const children = Children.toArray(actual['children'] as ReactNode);
    for (const [index, member] of members.entries()) {
      const child = children[index];
      const details = components[member.tag as keyof typeof components];
      if (!child || typeof child !== 'object' || !('type' in child) || child.type !== details) {
        violations.push(`identity: accordion member ${index + 1} must be a direct ${member.tag}`);
        continue;
      }
      const props = child.props as Props;
      for (const [name, value] of Object.entries(member.props)) {
        if (!equals(props[name], value))
          violations.push(`identity: accordion member ${index + 1} lost ${name}`);
      }
    }
  }
}
