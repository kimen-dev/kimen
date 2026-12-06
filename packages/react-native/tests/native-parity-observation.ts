import { screen } from '@testing-library/react-native';
import {
  computeAccessibleName,
  getRole,
  isAccessibilityElement,
  isHiddenFromAccessibility,
} from '@testing-library/react-native/dist/helpers/accessibility';
import { StyleSheet } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import type { TestInstance } from 'test-renderer';

function targets(root = screen.container) {
  return root.queryAll((node) => !isHiddenFromAccessibility(node) && isAccessibilityElement(node));
}

// The testing-library name walk does not filter hidden descendants.
export function exposedName(host: TestInstance): string {
  function visibleTree(node: TestInstance): TestInstance {
    return new Proxy(node, {
      get(target, property): unknown {
        if (property !== 'children') return Reflect.get(target, property, target) as unknown;
        return target.children.flatMap<string | TestInstance>((child) =>
          typeof child === 'string'
            ? [child]
            : isHiddenFromAccessibility(child)
              ? []
              : [visibleTree(child)],
        );
      },
    });
  }
  return isHiddenFromAccessibility(host) ? '' : (computeAccessibleName(visibleTree(host)) ?? '');
}

export function reading(
  root?: TestInstance,
  nameOf = computeAccessibleName,
): { role: ReturnType<typeof getRole>; name: string }[] {
  return targets(root).flatMap((node) => {
    const name = nameOf(node);
    if (!name) return [];
    for (let parent = node.parent; parent; parent = parent.parent) {
      // A caption grouped by a native link or option is read as part of that target.
      if (getRole(node) === 'text' && isAccessibilityElement(parent)) return [];
    }
    return [{ role: getRole(node), name }];
  });
}

export function display(root = screen.container): string[] {
  function hidden(node: TestInstance) {
    return StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>)?.display === 'none';
  }
  function runs(node: TestInstance): string {
    if (hidden(node)) return '';
    return node.children.map((child) => (typeof child === 'string' ? child : runs(child))).join('');
  }
  return root
    .queryAll((node) => {
      if (node.type !== 'Text' || hidden(node)) return false;
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type === 'Text' || hidden(parent)) return false;
      }
      return true;
    })
    .map(runs)
    .filter(Boolean);
}
