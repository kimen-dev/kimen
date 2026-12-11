import '#kimen-glyph/download';
import '#kimen-glyph/file-text';
import '#kimen-glyph/file';
import '#kimen-glyph/image';
import '#kimen-glyph/music';
import '#kimen-glyph/table';
import '#kimen-glyph/video';
import '#kimen-glyph/x';

import {
  fileIcon,
  formatFileProgress,
  formatFileSize,
  isImageThumbnailType,
} from '#kimen-shared/ki-file-card-format';
import { clampValue } from '#kimen-shared/ki-progress-math';
import { offendingScheme } from '#kimen-shared/url-scheme';
import { useEffect, useState } from 'react';
import { Image, Platform, Text, View } from 'react-native';

import { DisclosureAction } from './ai-disclosure.js';
import { passiveAccessibility } from './passive-focus.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { useFeedbackAnnouncement } from './feedback-announcement.js';
import { resolveKiFileCardProps } from './generated/ki-file-card.js';
import type { KiFileCardProps } from './generated/ki-file-card.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiFileCardAction,
  KiFileCardActionDetail,
  KiFileCardProps,
} from './generated/ki-file-card.js';

export function KiFileCard(props: KiFileCardProps) {
  const resolved = resolveKiFileCardProps(props);
  const text = useLocalizer('ki-file-card');
  const errorLabel = text('errorLabel', resolved.errorLabel);
  const uploadingLabel = text('uploadingLabel', resolved.uploadingLabel);
  const { direction, reducedMotion, tokens, typography } = useComponentTheme(
    'ki-file-card',
    'ki-button',
    'ki-progress',
  );
  const { name, type, size, state, locale, action, onOpen, onKiFileAction, thumbnailBlob } =
    resolved;
  const source = resolved.thumbnail?.trim();
  const [failedUrl, setFailedUrl] = useState<string>();
  const [blobPreview, setBlobPreview] = useState<{ blob: Blob; uri: string }>();
  const [previous, setPrevious] = useState({ source, thumbnailBlob });
  if (previous.source !== source || previous.thumbnailBlob !== thumbnailBlob) {
    setPrevious({ source, thumbnailBlob });
    if (previous.source !== source) setFailedUrl(undefined);
    if (previous.thumbnailBlob !== thumbnailBlob) setBlobPreview(undefined);
  }
  useEffect(() => {
    if (!thumbnailBlob || !isImageThumbnailType(thumbnailBlob.type)) return;
    // Android object URLs require an application-registered BlobProvider.
    const reader = new FileReader();
    let active = true;
    reader.onload = () => {
      if (!active || typeof reader.result !== 'string') return;
      setBlobPreview({ blob: thumbnailBlob, uri: reader.result });
      // FileReader has handed off its data URI. Release its own copy.
      reader.abort();
    };
    try {
      reader.readAsDataURL(thumbnailBlob);
    } catch {
      // Invalid or unavailable data leaves the file-type icon visible.
    }
    return () => {
      active = false;
      reader.onload = null;
      reader.abort();
    };
  }, [thumbnailBlob]);
  const url =
    source &&
    source !== failedUrl &&
    !offendingScheme(source) &&
    !source.startsWith('//') &&
    !source.includes('\\')
      ? source
      : undefined;
  const localPreview = blobPreview?.blob === thumbnailBlob ? blobPreview?.uri : undefined;
  const thumbnail = thumbnailBlob === undefined ? url : localPreview;
  const error = state === 'error';
  const uploading = state === 'uploading';
  const progress = clampValue(resolved.progress, 100);
  const determinate = resolved.progress !== undefined && Number.isFinite(resolved.progress);
  const metadata = [type, formatFileSize(size, locale)].filter(Boolean).join(' · ');
  const status = error
    ? errorLabel
    : uploading
      ? [uploadingLabel, determinate ? formatFileProgress(progress, locale) : '']
          .filter(Boolean)
          .join(' · ')
      : '';
  useFeedbackAnnouncement(status, false, Platform.OS === 'ios');

  const ink = tokens['ki-file-card-fg'];
  const glyph = tokens['ki-button-xs-icon-size'];
  const strokeWidth = tokens['ki-glyph-stroke-width'];
  const tileSize = tokens['ki-button-sm-height'];
  const radius = tokens['ki-button-sm-radius'];
  const zero = tokens['ki-layout-spacing-zero'];
  const outline = tokens['ki-outline-hairline-width'];
  const indicator = tokens['ki-progress-indicator-color'];
  const trackHeight = tokens['ki-progress-linear-thickness'];
  const trackRadius = tokens['ki-progress-linear-radius'];
  const fillWidth = `${String(progress)}%` as const;
  const title = (
    <Text
      style={{
        ...typography['body-1'],
        color: ink,
        fontWeight: tokens['ki-typography-weight-body-semibold'],
      }}
    >
      {name}
    </Text>
  );
  return (
    <View
      testID={resolved.testID}
      style={{
        direction,
        flexDirection: 'row',
        alignItems: 'center',
        gap: tokens['ki-spacing-standard-inset'],
        padding: tokens['ki-layout-spacing-lg'],
        borderWidth: outline,
        borderColor: tokens[error ? 'ki-file-card-error-border' : 'ki-file-card-border'],
        borderRadius: tokens['ki-file-card-radius'],
        backgroundColor: tokens['ki-file-card-bg'],
      }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: tileSize,
          height: tileSize,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius,
          overflow: 'hidden',
          backgroundColor: tokens['ki-file-card-tile-bg'],
        }}
      >
        {thumbnail ? (
          <Image
            key={thumbnail}
            source={{ uri: thumbnail }}
            style={{ width: tileSize, height: tileSize }}
            resizeMode="cover"
            onError={() => {
              if (thumbnailBlob === undefined) setFailedUrl(thumbnail);
              else setBlobPreview((current) => (current === blobPreview ? undefined : current));
            }}
          />
        ) : (
          <DecorativeGlyph
            name={fileIcon(type, name)}
            size={glyph}
            ink={tokens['ki-file-card-tile-fg']}
            strokeWidth={strokeWidth}
          />
        )}
      </View>
      <View style={{ flex: 1, minWidth: zero, gap: tokens['ki-layout-spacing-xs'] }}>
        {onOpen ? (
          <DisclosureAction
            label={`${text('openLabel', resolved.openLabel)} ${name}`}
            onActivate={() => {
              onOpen({ name });
            }}
            style={{ alignSelf: 'flex-start', alignItems: 'flex-start' }}
            paint={(pressed) => ({
              backgroundColor: pressed ? tokens['ki-state-layer-pressed'] : undefined,
              outlineColor: pressed ? ink : undefined,
              outlineWidth: pressed ? outline : undefined,
            })}
          >
            {title}
          </DisclosureAction>
        ) : (
          title
        )}
        {metadata ? (
          <Text style={{ ...typography['caption-1'], color: tokens['ki-text-med-em'] }}>
            {metadata}
          </Text>
        ) : null}
        <Text
          accessibilityLiveRegion={Platform.OS === 'android' ? 'polite' : undefined}
          style={{
            ...typography['caption-1'],
            color: tokens[error ? 'ki-file-card-error-fg' : 'ki-text-med-em'],
          }}
        >
          {status}
        </Text>
        {uploading && (
          <View
            {...passiveAccessibility()}
            accessibilityRole="progressbar"
            accessibilityLabel={`${uploadingLabel} ${name}`}
            accessibilityValue={determinate ? { min: 0, max: 100, now: progress } : undefined}
            style={{
              minHeight: trackHeight,
              backgroundColor: determinate ? tokens['ki-progress-track-color'] : indicator,
              borderRadius: trackRadius,
              overflow: 'hidden',
            }}
          >
            {determinate && (
              <View style={{ width: fillWidth, height: trackHeight, backgroundColor: indicator }} />
            )}
          </View>
        )}
      </View>
      {(action === 'remove' || action === 'download') && (
        <DisclosureAction
          label={`${action === 'remove' ? text('removeLabel', resolved.removeLabel) : text('downloadLabel', resolved.downloadLabel)} ${name}`}
          onActivate={() => {
            onKiFileAction?.({ action, name });
          }}
          style={{ borderRadius: tokens['ki-button-xs-radius'] }}
        >
          {(pressed) => (
            <View
              style={{
                width: tokens['ki-button-xs-height'],
                height: tokens['ki-button-xs-height'],
                borderRadius: tokens['ki-button-xs-radius'],
                backgroundColor:
                  tokens[
                    pressed
                      ? 'ki-button-quaternary-neutral-active-bg'
                      : 'ki-button-quaternary-neutral-rest-bg'
                  ],
                outlineColor: pressed ? ink : undefined,
                outlineWidth: pressed ? outline : undefined,
                alignItems: 'center',
                justifyContent: 'center',
                transform:
                  pressed && !reducedMotion
                    ? [{ scale: tokens['ki-motion-scale-pressed'] }]
                    : undefined,
              }}
            >
              <DecorativeGlyph
                name={action === 'remove' ? 'x' : 'download'}
                size={glyph}
                ink={ink}
                strokeWidth={strokeWidth}
              />
            </View>
          )}
        </DisclosureAction>
      )}
    </View>
  );
}
