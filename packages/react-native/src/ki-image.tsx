import '#kimen-glyph/image';

import {
  imageFallbackName,
  isCurrentImageAttempt,
  refusedImageSource,
  showImageSource,
} from '#kimen-shared/ki-image-presentation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Image, Pressable, View } from 'react-native';
import type { ImageLoadEvent } from 'react-native';

import { accessibleGraphic } from './accessible-graphic.js';
import { useNativeFocus } from './native-focus.js';
import { ContentFocus, ImagePressOutline } from './content-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { resolveKiImageProps } from './generated/ki-image.js';
import type { KiImageProps } from './generated/ki-image.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlayContent } from './overlay-content.js';
import { overlayTextRuns } from './overlay-text.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type { KiImageProps } from './generated/ki-image.js';

const ratios = {
  '1:1': 1,
  '4:3': 4 / 3,
  '3:2': 3 / 2,
  '16:9': 16 / 9,
  auto: 16 / 9,
};

type ImageAttemptProps = ReturnType<typeof resolveKiImageProps>;

function ImageAttempt({
  alt: description,
  caption,
  decorative,
  fallbackLabel,
  fit,
  onEnlarge,
  onKiError,
  openImageLabel,
  radius,
  ratio,
  src,
  testID,
}: ImageAttemptProps): ReactElement {
  const text = useLocalizer('ki-image');
  const { boldText, direction, tokens } = useComponentTheme('ki-image');
  const requested = src.trim();
  const refused =
    refusedImageSource(requested) || requested.startsWith('//') || requested.includes('\\');
  const active = useRef(false);
  const invoker = useRef<OverlayFocusTarget>(null);
  const latestHandoff = useRef(0);
  const reported = useRef(false);
  const notified = useRef(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [naturalRatio, setNaturalRatio] = useState<number>();
  const { focused, focusEvents } = useNativeFocus();
  const [pressed, setPressed] = useState(false);
  const alt = description?.trim() ?? '';
  const showImage = showImageSource(requested, decorative || alt, refused || failed);
  const hasInvoker = Boolean(!decorative && alt && onEnlarge);
  const canEnlarge = hasInvoker && loaded && Boolean(showImage);
  const target = tokens['ki-layout-touch-target'];
  const zero = tokens['ki-layout-spacing-zero'];
  const shape =
    radius === 'none' ? zero : tokens[radius === 'md' ? 'ki-image-radius-md' : 'ki-image-radius'];
  const hasCaption = overlayTextRuns(caption).length > 0;
  const frameRatio =
    ratio === 'auto'
      ? (naturalRatio ?? ratios.auto)
      : Object.hasOwn(ratios, ratio)
        ? ratios[ratio]
        : ratios.auto;

  useLayoutEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  useEffect(() => {
    if (!failed || notified.current) return;
    notified.current = true;
    onKiError?.();
  }, [failed, onKiError]);

  function fail(): void {
    if (!isCurrentImageAttempt(active.current, reported.current)) return;
    reported.current = true;
    setFailed(true);
  }

  useEffect(() => {
    if (refused && isCurrentImageAttempt(active.current, reported.current)) {
      reported.current = true;
      setFailed(true);
    }
  }, [refused]);

  function recordImage(event: ImageLoadEvent): void {
    if (!isCurrentImageAttempt(active.current, reported.current)) return;
    const { width, height } = event.nativeEvent.source;
    if (width > 0 && height > 0) setNaturalRatio(width / height);
    setLoaded(true);
  }

  function enlarge(): void {
    if (!canEnlarge || !isCurrentImageAttempt(active.current, reported.current)) return;
    const target = invoker.current;
    const handoff = ++latestHandoff.current;
    let restored = false;
    onEnlarge?.(requested, () => {
      if (
        restored ||
        !active.current ||
        !target ||
        invoker.current !== target ||
        latestHandoff.current !== handoff
      )
        return;
      restored = true;
      focusOverlayTarget(target);
    });
  }

  return (
    <View testID={testID} style={{ direction, gap: tokens['ki-image-caption-gap'] }}>
      <View>
        <View
          {...accessibleGraphic(
            decorative || canEnlarge
              ? undefined
              : showImage
                ? alt
                : imageFallbackName(text('fallbackLabel', fallbackLabel), alt),
          )}
          style={{
            overflow: 'hidden',
            aspectRatio: frameRatio,
            minWidth: hasInvoker ? target : undefined,
            minHeight: hasInvoker ? target : undefined,
            borderRadius: shape,
            backgroundColor: tokens['ki-image-fallback-bg'],
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {showImage ? (
            <Image
              accessible={false}
              importantForAccessibility="no"
              source={{ uri: requested }}
              resizeMode={fit === 'contain' ? 'contain' : 'cover'}
              onLoad={recordImage}
              onError={fail}
              style={{ alignSelf: 'stretch', flex: 1 }}
            />
          ) : (
            <DecorativeGlyph
              name="image"
              size={tokens['ki-image-fallback-icon-size']}
              ink={tokens['ki-image-fallback-fg']}
              strokeWidth={tokens['ki-image-fallback-icon-stroke-width']}
            />
          )}
        </View>
        {canEnlarge && (
          <Pressable
            ref={invoker}
            accessible
            focusable
            accessibilityRole="button"
            accessibilityLabel={text('openImageLabel', openImageLabel).replaceAll('{alt}', alt)}
            onPress={enlarge}
            onAccessibilityTap={enlarge}
            {...focusEvents}
            onPressIn={() => {
              setPressed(true);
            }}
            onPressOut={() => {
              setPressed(false);
            }}
            style={{
              position: 'absolute',
              top: zero,
              bottom: zero,
              start: zero,
              end: zero,
              minWidth: target,
              minHeight: target,
              borderRadius: shape,
            }}
          />
        )}
        {canEnlarge && pressed && <ImagePressOutline radius={shape} />}
        {canEnlarge && focused && <ContentFocus radius={shape} />}
      </View>
      {hasCaption && (
        <OverlayContent
          style={{
            color: tokens['ki-image-caption-fg'],
            fontFamily: tokens['ki-image-caption-font-family'],
            fontSize: tokens['ki-image-caption-font-size'],
            lineHeight: tokens['ki-image-caption-line-height'],
            fontWeight: boldText ? tokens['ki-typography-weight-body-bold'] : undefined,
          }}
        >
          {caption}
        </OverlayContent>
      )}
    </View>
  );
}

/** Loads one native image with a described fallback and an optional host enlargement action. */
export function KiImage(props: KiImageProps): ReactElement {
  const resolved = resolveKiImageProps(props);
  return <ImageAttempt key={resolved.src} {...resolved} />;
}
