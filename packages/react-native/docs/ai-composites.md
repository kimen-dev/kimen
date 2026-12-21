# AI and content composites

Import each view from its package subpath. Supply the matching token groups for the app's theme in `KimenThemeProvider`. Layout follows the native reading direction and text scales with the system.

| View | Token groups |
| --- | --- |
| `KiAiLabel` | `ki-ai-label`, `ki-popover` |
| `KiCitation` | `ki-sources`, `ki-popover` |
| `KiFileCard` | `ki-file-card`, `ki-button`, `ki-progress`. File actions use the quaternary button group for their glyph and pressed paint. |
| `KiMarkdown` | `ki-markdown`, `ki-checkbox`. Include `ki-link`, `ki-code-block`, `ki-note` and `ki-divider` when their content appears. Copy actions use `ki-copy-button` and `ki-button`. Absolute links expose a localized system handoff hint. Register a custom `ki-markdown.externalLinkHint` locale message to supply the app’s wording. |
| `KiTranscript` | `ki-transcript`, `ki-button`. Search adds `ki-input`. Copy adds `ki-copy-button`, `ki-icon-button`, `ki-icon` and `ki-spinner`. |

For provenance and citations, place the trigger in a `View` beside the text it describes. A label with a blank explanation is a static mark. The stock disclosure keeps its generated name. An explicit trigger name takes precedence, and a localized mark supplies its visible text when the trigger name is omitted. A mark with no readable text uses the generated fallback. Add the field's provenance to its accessible hint when the label describes a suggested form value.

```tsx
<KiAiLabel
  explanation="Suggested from your incident notes."
  model="Summary model"
  revertible
  onKiRevert={restoreOriginal}
/>

<KiCitation
  citationRef="methods"
  citationOrder={['methods', 'findings', 'methods']}
  citationSources={[
    { id: 'findings', sourceTitle: 'Findings', href: '/findings' },
    { id: 'methods', sourceTitle: 'Methods', href: 'https://example.org/study' },
  ]}
/>
```

Pass each answer's own sources and reference order. Repeated references keep their first number. Use `snippet` for a local excerpt without a destination. The named panel opens through platform activation and contains a close action. Android Back or Escape, iOS Accessibility Escape and an outside press also dismiss it. The overlay restores screen-reader focus to its invoker. Hardware traversal and focus belong to the platform.

```tsx
<KiFileCard
  name="q3-runs.csv"
  type="CSV"
  size={1468006}
  state="uploading"
  progress={64}
  action="download"
  onOpen={({ name }) => openAttachment(name)}
  onKiFileAction={({ action, name }) => actOnAttachment(action, name)}
/>
```

The card announces upload progress and failures. Omitting progress leaves the upload indeterminate. A rejected or failed thumbnail falls back to the file glyph. Supply an open callback to expose the open control. The app handles open, download and removal.

```tsx
<KiMarkdown
  srcText={answer}
  streaming={answerInProgress}
  allowedOrigins={['https://docs.example']}
  allowImages
  writeClipboard={clipboard.writeText}
/>

<KiTranscript
  segments={segments}
  currentTime={playbackPosition}
  searchable
  onKiSeek={({ time }) => seekTo(time)}
  writeClipboard={clipboard.writeText}
/>
```

Markdown accepts inert text and uses native views for blocks, code, images and links. Allowed origins use canonical HTTP(S) origins. An empty origin list blocks all destinations. With the origin list omitted, relative links go to the theme provider's router. Inline links are individually focusable native controls in reading order, with a visible theme focus ring. Copy controls appear when the app supplies a clipboard callback.

Give the transcript a bounded parent when its cues should scroll independently. Pass `src` and `loadCaptions(url, signal)` to read WebVTT through the app. Inline segments take precedence. Update `currentTime` from playback and handle seek requests in the app. The current cue uses the selected-row theme and is announced while focus stays where the reader left it.

### Local file thumbnails

Pass a small image Blob from the host to `KiFileCard` as `thumbnailBlob`.
The native reader supplies the preview to the image view. A failed read or
decode shows the file-type icon. Clear `thumbnailBlob` to use `thumbnail`
with its standard URL policy.
