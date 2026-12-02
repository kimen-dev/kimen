# Kimen for React Native

Native React components for Expo Go and bare React Native on the New Architecture. Each component has its own entry and uses the same generated contract and token sources as Kimen for web.

Choose one native theme and the token groups your screen uses. This example uses a text button and its loading ring.

```tsx
import { KiButton } from '@kimen/react-native/ki-button';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';

export function SaveAction({ label, onSave }: { label: string; onSave: () => void }) {
  return (
    <KimenThemeProvider theme={selectNativeTheme} groups={[button, spinner]}>
      <KiButton onClick={onSave}>{label}</KiButton>
    </KimenThemeProvider>
  );
}
```

For Material 3, import the selector and groups from `theme/material3`. Install the matching `ki-icon` group when rendering a `KiIcon`. Register each glyph with a side-effect import such as `@kimen/react-native/icons/x`. The app owns native font registration and handles relative links through the provider's `onNavigate` callback.

The [display primitives guide](docs/display-primitives.md) covers avatar stacks, counter slots, loading placeholders and links.

The package is private during device review. [Foundation spec](../../specs/277-react-native-foundation/spec.md) · [Component recipe](../../specs/277-react-native-foundation/plan.md#recipe-for-native-components)
