import { useState } from 'react';
import { Image } from 'react-native';

import { markdownNativeUrl } from './markdown-url.js';
import { passiveAccessibility } from './passive-focus.js';

export function MarkdownImage({
  href,
  alt,
  size,
  origins,
}: {
  href: string;
  alt: string;
  size: number;
  origins: readonly string[] | undefined;
}) {
  const uri = markdownNativeUrl(href, origins);
  const [failed, setFailed] = useState(false);
  return failed || !uri ? (
    alt
  ) : (
    <Image
      {...(alt
        ? passiveAccessibility()
        : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' })}
      accessibilityRole={alt ? 'image' : undefined}
      accessibilityLabel={alt || undefined}
      source={{ uri }}
      resizeMode="contain"
      style={{ width: size, height: size }}
      onError={() => {
        setFailed(true);
      }}
    />
  );
}
