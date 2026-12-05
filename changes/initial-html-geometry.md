# Initial HTML and registration geometry

## Minor

- React wrappers render Avatar size, Card variant, and EmptyState size and surface in the initial host HTML when supplied. Card reflects its existing variant attribute as the property changes.
- The opt-in token page contract reserves standalone Avatar space before registration.

## Patch

- React wrappers preserve host classes in server HTML and keep component- and application-owned classes through hydration and updates.
- The EmptyState guide shows how to reserve a localized layout and keep neighboring form actions in place.
- Card keeps its content and focus indicators opaque during entry.
