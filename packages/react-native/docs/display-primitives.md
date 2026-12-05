# Native display primitives

Import each view and its matching token group. Select the same brand for all groups in a provider. The provider follows the device scheme by default. Pass `scheme="dark"` to preview dark appearance, or import the selector and groups from `theme/material3` to preview Material 3. Native preference changes update mounted content.

```tsx
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiAvatarGroup } from '@kimen/react-native/ki-avatar-group';
import { KiCounter } from '@kimen/react-native/ki-counter';
import { KiStatus } from '@kimen/react-native/ki-status';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as avatar } from '@kimen/react-native/theme/onmars/ki-avatar';
import { tokens as avatarGroup } from '@kimen/react-native/theme/onmars/ki-avatar-group';
import { tokens as counter } from '@kimen/react-native/theme/onmars/ki-counter';
import { tokens as status } from '@kimen/react-native/theme/onmars/ki-status';

<KimenThemeProvider theme={selectNativeTheme} groups={[avatar, avatarGroup, counter, status]}>
  <KiAvatarGroup max={2} size="sm">
    <KiAvatar label="Ana García, 3 unread" initials="AG" counter={<KiCounter value={3} />} />
    <KiAvatar label="Remy Ortiz" initials="RO" status={<KiStatus label="Online" tone="success" ring />} />
    <KiAvatar label="Sami Chen" initials="SC" />
  </KiAvatarGroup>
</KimenThemeProvider>
```

- **Avatar and avatar group** display native portraits, supplied initials or a registered person glyph. A label names the image, and a slotted status can carry a separate name. A group sizes its direct avatars, removes members above its cap and exposes the remaining count as text. Use the avatar and avatar-group token groups together.
- **Badge and counter** display short labels and capped counts. Compose the counter through the trigger's slot, including `KiIconButton` or `KiAvatar`. Put the count or presence in the trigger label and announce important updates from the app. A theme override of `ki-counter-ring` can match the component's enclosing surface.
- **Divider, indicator and status** supply visual separation, sequence position and presence. Put vertical dividers in a native row and horizontal ones in a column. Give an indicator a sequence label. A status with a label exposes one image, and a status without a label is decorative.
- **Feature icon** centers a decorative registered `KiIcon` beside a visible heading. Include the icon token group and load the specific glyph. The tile supplies the glyph's size and ink. Increased contrast adds a visible edge.
- **Skeleton** reserves loading space. Supply dimensions as dp strings, px, rem or percentages. Put the busy state and accessible name on the app's containing region. System reduced motion, increased contrast and `animated={false}` produce a static placeholder.

```tsx
import { Text } from 'react-native';
import { KiLink } from '@kimen/react-native/ki-link';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';

<KimenThemeProvider theme={selectNativeTheme} groups={[link]} onNavigate={navigate}>
  <Text>Read the <KiLink inline href="/catalog">catalog contract</KiLink>.</Text>
  <KiLink href="https://example.com" underline="hover" external externalLabel="Opens the browser">
    Source
  </KiLink>
</KimenThemeProvider>
```

Standalone links supply a 44 × 44 dp target and a themed focus outline. Within a React Native Text paragraph, set `inline` to inherit the paragraph metrics and use the text span as the target under the WCAG 2.5.8 inline exception. `underline` controls appearance in either placement. Relative destinations go to the app router and allowed absolute URLs go to system Linking. An external link displays a marker and can supply localized handoff text through `externalLabel`. Standalone links expose it as a hint. Inline links on iOS announce it at activation. The app owns download and custom-scheme flows.

## External counters

Use `KiCounter anchorRef` when the trigger has no counter slot. Keep a native
view mounted at the trigger and place the counter after the scroll view inside
a bounded wrapper that matches its viewport. The counter measures the trigger
against that wrapper and hides at zero intersection. Re-render the counter
from `onScroll` when the trigger moves inside the viewport. The counter is
decorative, so keep its meaning in the trigger's accessible name.

```tsx
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { KiCounter } from '@kimen/react-native/ki-counter';

function Inbox({ openInbox }: { openInbox: () => void }) {
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const [, setScrollOffset] = useState(0);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => setScrollOffset(nativeEvent.contentOffset.y)}
      >
        <Pressable ref={anchorRef} accessibilityLabel="Inbox, 3 unread" onPress={openInbox}>
          <Text>Inbox</Text>
        </Pressable>
      </ScrollView>
      <KiCounter anchorRef={anchorRef} value={3} />
    </View>
  );
}
```
