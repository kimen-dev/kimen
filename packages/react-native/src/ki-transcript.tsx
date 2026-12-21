import '#kimen-glyph/search';

import { currentCue, parseWebVtt, transcriptSegments } from '#kimen-shared/ki-transcript-model';
import type { KiTranscriptSegment } from '#kimen-shared/ki-transcript-model';
import {
  transcriptCopyText,
  transcriptCueAction,
  transcriptMatches,
  transcriptSpeakerInitials,
} from '#kimen-shared/ki-transcript-playback';
import { offendingScheme } from '#kimen-shared/url-scheme';
import { useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';

import { DisclosureAction } from './ai-disclosure.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { announceFeedback, useFeedbackAnnouncement } from './feedback-announcement.js';
import { resolveKiTranscriptProps } from './generated/ki-transcript.js';
import type { KiTranscriptProps } from './generated/ki-transcript.js';
import { NamedCopyButton } from './copy-control.js';
import { KiAvatar } from './ki-avatar.js';
import { KiInput } from './ki-input.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiTranscriptProps, KiTranscriptSegment } from './generated/ki-transcript.js';

interface Captions {
  url: string;
  cues?: readonly KiTranscriptSegment[];
  failed?: true;
}
const empty: readonly KiTranscriptSegment[] = [];

function useCaptions(
  segments: KiTranscriptProps['segments'],
  src: string | undefined,
  loadCaptions: KiTranscriptProps['loadCaptions'],
) {
  const inline = useMemo(() => transcriptSegments(segments), [segments]);
  const url = inline ? undefined : src?.trim();
  const load = useRef(loadCaptions);
  const canLoad = Boolean(
    url && loadCaptions && !offendingScheme(url) && !url.startsWith('//') && !url.includes('\\'),
  );
  const [result, setResult] = useState<Captions>();
  useInsertionEffect(() => {
    load.current = loadCaptions;
  }, [loadCaptions]);
  useEffect(() => {
    if (!url || !canLoad) {
      setResult(undefined);
      return;
    }
    const controller = new AbortController();
    const reader = load.current;
    if (!reader) return;
    setResult(undefined);
    void (async () => {
      try {
        const contents = await reader(url, controller.signal);
        if (!controller.signal.aborted) setResult({ url, cues: parseWebVtt(contents) });
      } catch {
        if (!controller.signal.aborted) setResult({ url, failed: true });
      }
    })();
    return () => {
      controller.abort();
    };
  }, [canLoad, url]);

  if (!url) return { cues: inline ?? empty, state: 'idle' } as const;
  if (!canLoad) return { cues: empty, state: 'error' } as const;
  if (result?.url !== url) return { cues: empty, state: 'loading' } as const;
  return { cues: result.cues ?? empty, state: result.failed ? 'error' : 'idle' } as const;
}

export function KiTranscript(props: KiTranscriptProps) {
  const resolved = resolveKiTranscriptProps(props);
  const localized = useLocalizer('ki-transcript');
  const { direction, typography, tokens, increasedContrast } = useComponentTheme(
    'ki-transcript',
    'ki-button',
  );
  const { groups } = useThemeContext();
  const { cues, state } = useCaptions(resolved.segments, resolved.src, resolved.loadCaptions);
  const [query, setQuery] = useState('');
  if (!resolved.searchable && query) setQuery('');
  const matches = useMemo(() => new Set(transcriptMatches(cues, query)), [cues, query]);
  const copy = useMemo(() => transcriptCopyText(cues), [cues]);
  const selected = currentCue(cues, resolved.currentTime ?? -1);
  // Keep the cue identity stable across search and playback updates.
  const message = selected ? transcriptCopyText([selected]) : undefined;
  const selectedKey = selected
    ? [cues.indexOf(selected), selected.start, selected.end, message].join(':')
    : undefined;
  const spoken = useRef<string>(undefined);
  useEffect(() => {
    if (spoken.current === selectedKey) return;
    spoken.current = selectedKey;
    if (message) announceFeedback(message, false);
  }, [selectedKey, message]);

  const status =
    state === 'loading'
      ? localized('loadingLabel', resolved.loadingLabel)
      : state === 'error'
        ? localized('errorLabel', resolved.errorLabel)
        : cues.length === 0
          ? localized('emptyLabel', resolved.emptyLabel)
          : matches.size === 0
            ? localized('noResultsLabel', resolved.noResultsLabel)
            : '';
  useFeedbackAnnouncement(status, false, Platform.OS === 'ios');

  const panelInk = tokens['ki-transcript-panel-fg'];
  const gap = tokens['ki-layout-spacing-md'];
  const outline = tokens['ki-focus-ring-width'];
  const zero = tokens['ki-layout-spacing-zero'];
  const heading = { ...typography['title-1'], color: panelInk };
  const seek = resolved.onKiSeek;
  const timeFont = {
    ...typography['caption-2'],
    fontWeight: tokens['ki-typography-weight-body-medium'],
    fontFamily: seek ? typography['caption-2'].fontFamily : tokens['ki-typography-family-mono'],
    writingDirection: 'ltr' as const,
  };

  return (
    <View
      testID={resolved.testID}
      style={{
        direction,
        backgroundColor: tokens['ki-transcript-panel-bg'],
        borderRadius: tokens['ki-transcript-panel-radius'],
        borderWidth: tokens['ki-layout-rule-width'],
        borderColor: tokens[increasedContrast ? 'ki-outline-strong' : 'ki-outline-low-em'],
        padding: tokens['ki-layout-spacing-lg'],
        gap,
        flexShrink: 1,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
        <Text accessibilityRole="header" style={{ ...heading, flexShrink: 1 }}>
          {localized('heading', resolved.heading)}
        </Text>
        {resolved.writeClipboard && copy ? (
          <NamedCopyButton
            size="sm"
            label={localized('copyLabel', resolved.copyLabel)}
            copyErrorLabel={localized('copyErrorLabel', resolved.copyErrorLabel)}
            copiedLabel={localized('copiedLabel', resolved.copiedLabel)}
            value={copy}
            writeClipboard={resolved.writeClipboard}
          />
        ) : null}
      </View>
      {resolved.searchable && (
        <KiInput
          label={localized('searchLabel', resolved.searchLabel)}
          labelHidden
          type="search"
          size="sm"
          placeholder={localized('searchPlaceholderLabel', resolved.searchPlaceholderLabel)}
          value={query}
          onInput={({ value }) => {
            setQuery(value);
          }}
          start={
            <DecorativeGlyph
              name="search"
              size={tokens['ki-button-xs-icon-size']}
              ink={panelInk}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          }
        />
      )}
      {!!status && (
        <Text
          accessibilityLiveRegion={Platform.OS === 'android' ? 'polite' : undefined}
          style={{ ...typography['body-1'], color: panelInk }}
        >
          {status}
        </Text>
      )}
      {matches.size > 0 && (
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
          <View role="list" accessibilityLabel={localized('heading', resolved.heading)}>
            {cues.map((cue, index) => {
              if (!matches.has(cue)) return null;
              const active = cue === selected;
              const {
                label,
                time,
                seek: request,
              } = transcriptCueAction(cue, localized('seekLabel', resolved.seekLabel));
              const ink = active ? tokens['ki-transcript-current-fg'] : panelInk;
              const initials = transcriptSpeakerInitials(cue.speaker);
              const timestamp = (
                <Text
                  style={{
                    ...timeFont,
                    color: active ? ink : tokens['ki-transcript-time-link-color'],
                  }}
                >
                  {time}
                </Text>
              );
              return (
                <View
                  key={`${String(index)}:${String(cue.start)}:${String(cue.end)}`}
                  role="listitem"
                  accessibilityState={active ? { selected: true } : undefined}
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    alignItems: 'flex-start',
                    gap,
                    padding: gap,
                    backgroundColor: active ? tokens['ki-transcript-current-bg'] : undefined,
                    borderStartWidth: outline,
                    borderStartColor: active
                      ? tokens['ki-transcript-current-marker-color']
                      : tokens['ki-transcript-panel-bg'],
                  }}
                >
                  {seek ? (
                    <DisclosureAction
                      label={label}
                      style={{ justifyContent: 'flex-start' }}
                      onActivate={() => {
                        seek(request);
                      }}
                      paint={(pressed) => ({
                        backgroundColor: pressed ? tokens['ki-state-layer-pressed'] : undefined,
                        outlineColor: pressed ? ink : undefined,
                        outlineWidth: pressed ? outline : undefined,
                      })}
                    >
                      {timestamp}
                    </DisclosureAction>
                  ) : (
                    timestamp
                  )}
                  {initials && groups.has('ki-avatar') && (
                    <View
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    >
                      <KiAvatar size="xs" initials={initials} />
                    </View>
                  )}
                  <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: zero }}>
                    {cue.speaker ? (
                      <Text
                        style={{
                          ...typography['caption-2'],
                          fontWeight: tokens['ki-typography-weight-body-semibold'],
                          color: ink,
                        }}
                      >
                        {cue.speaker}
                      </Text>
                    ) : null}
                    <Text
                      accessibilityState={active ? { selected: true } : undefined}
                      style={{ ...typography['body-2'], color: ink }}
                    >
                      {cue.text}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
