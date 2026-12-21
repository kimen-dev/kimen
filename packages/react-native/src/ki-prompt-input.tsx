import '#kimen-glyph/arrow-up';
import '#kimen-glyph/paperclip';
import '#kimen-glyph/square';
import '#kimen-glyph/x';

import { arrayData } from '#kimen-shared/array-data';
import {
  canSendPrompt,
  isBusyBar,
  promptFileFeedback,
  selectAttachments,
  shouldSubmit,
} from '#kimen-shared/ki-prompt-input-files';
import {
  expandMentionRange,
  findMention,
  isMentionTrigger,
  updateMentionRanges,
} from '#kimen-shared/ki-prompt-input-mentions';
import type { MentionQuery, MentionRange } from '#kimen-shared/ki-prompt-input-mentions';
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useInsertionEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentRef } from 'react';
import { Text, TextInput, View } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { FieldMessage } from './field-ui.js';
import { announceFeedback, useFeedbackAnnouncement } from './feedback-announcement.js';
import { formInk } from './form-contrast.js';
import { useFormDisabled, useKiFormField } from './form-controller.js';
import { resolveKiPromptInputProps } from './generated/ki-prompt-input.js';
import { useLocalizer } from './locale-text.js';
import type { KiPromptInputProps, KiPromptMentionSuggestion } from './generated/ki-prompt-input.js';
import { NavigationName } from './navigation-accessibility.js';
import { nativeContent } from './native-content.js';
import { useOverlayEscape } from './overlay-escape.js';
import { focusOverlayField, focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { separatorPaint } from './separator-paint.js';
import { editedRange } from './text-edits.js';
import type { DraftSelection } from './text-edits.js';
import { useComponentTheme } from './theme-context.js';

export type {
  KiPromptInputProps,
  KiPromptMentionSuggestion,
  KiPromptMentionToken,
  KiPromptMentionTrigger,
  KiPromptSuggestDetail,
} from './generated/ki-prompt-input.js';

export type KiPromptInputSubmitDetail = Parameters<
  NonNullable<KiPromptInputProps['onKiSubmit']>
>[0];
export interface KiPromptInputAttachmentController {
  addAttachments(files: KiPromptInputSubmitDetail['files']): void;
}

type PromptFile = KiPromptInputSubmitDetail['files'][number];
interface Draft {
  text: string;
  tokens: MentionRange[];
}
interface Selection {
  start: number;
  end: number;
}

interface MentionRequest {
  query: MentionQuery;
  label: string;
  draft: string;
  caret: number;
  triggers: string;
}
interface MentionResults {
  request: MentionRequest;
  items: readonly KiPromptMentionSuggestion[];
}

const emptyAttachments: { files: readonly PromptFile[]; feedback: string } = {
  files: [],
  feedback: '',
};

export function KiPromptInput(props: KiPromptInputProps) {
  const options = resolveKiPromptInputProps(props);
  const {
    accept,
    attachLabel,
    attachmentRef,
    attachments,
    attachmentsLabel,
    busyLayout,
    busyMessage,
    closeLabel,
    commandLabel,
    defaultValue,
    disabled: ownDisabled,
    fileCountMessage,
    fileSizeMessage,
    fileTypeMessage,
    label,
    maxFiles,
    maxSize,
    mentionAddedLabel,
    mentionLabel,
    mentionRemovedLabel,
    mentionResultsLabel,
    name,
    onInput,
    onKiStop,
    onKiSubmit,
    onKiSuggest,
    pickAttachments,
    placeholder,
    provided,
    removeLabel,
    sendLabel,
    status,
    stopLabel,
    submitOn,
    tools,
    top,
    triggers,
    triggersJson,
    value,
    writingMessage,
  } = options;
  const localized = useLocalizer('ki-prompt-input');
  const typeMessage = localized('fileTypeMessage', fileTypeMessage);
  const sizeMessage = localized('fileSizeMessage', fileSizeMessage);
  const countMessage = localized('fileCountMessage', fileCountMessage);
  const closeText = localized('closeLabel', closeLabel);
  const disabled = useFormDisabled(ownDisabled);
  const { direction, fontScale, tokens, typography, reducedMotion } =
    useComponentTheme('ki-prompt-input');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const enclosure = useRef<ComponentRef<typeof View>>(null);
  const initialText = useRef(defaultValue ?? '');
  const [draft, setDraft] = useState<Draft>(() => ({
    text: provided.value ? (value ?? '') : initialText.current,
    tokens: [],
  }));
  const [fileBatch, setFileBatch] = useState(emptyAttachments);
  const [focused, setFocused] = useState(false);
  const [contentSize, setContentSize] = useState<{ text: string; height: number }>();
  const [naturalHeight, setNaturalHeight] = useState<number>();
  const [scrollOffset, setScrollOffset] = useState(0);
  const [bodyHeight, setBodyHeight] = useState<number>();
  const [selection, setSelection] = useState<Selection>();
  const nativeSelection = useRef<DraftSelection | undefined>(undefined);
  const [suggestions, setSuggestions] = useState<MentionResults>();
  const request = useRef<MentionRequest | undefined>(undefined);
  const picker = useRef<object | undefined>(undefined);
  const sent = useRef(false);
  const text = provided.value ? (value ?? '') : draft.text;
  const ranges = draft.text === text ? draft.tokens : [];
  if (draft.text !== text) setDraft({ text, tokens: [] });
  const permitted = Boolean(accept?.trim());
  const files = permitted ? fileBatch.files : emptyAttachments.files;
  const fileFeedback = permitted ? fileBatch.feedback : '';
  if (!permitted && fileBatch !== emptyAttachments) setFileBatch(emptyAttachments);
  const streaming = status === 'streaming';
  const busyBar = isBusyBar(busyLayout, status);
  // Stop replaces Send while streaming, and while pending in the bar layout.
  const stopping = streaming || busyBar;
  const canSend = canSendPrompt(disabled, status, text, files.length);
  const triggerList =
    triggers === undefined && triggersJson === undefined
      ? [
          { char: '@', label: localized('mentionLabel', mentionLabel) },
          { char: '/', label: localized('commandLabel', commandLabel) },
        ]
      : arrayData(triggers, triggersJson).filter(isMentionTrigger);
  const signature = JSON.stringify(triggerList);
  const results =
    !disabled &&
    !busyBar &&
    suggestions?.request.draft === text &&
    suggestions.request.triggers === signature &&
    suggestions.items.length > 0
      ? suggestions
      : undefined;
  const active = useRef({
    accept,
    disabled,
    maxFiles,
    maxSize,
    signature,
    fileTypeMessage: typeMessage,
    fileSizeMessage: sizeMessage,
    fileCountMessage: countMessage,
  });

  const addAttachments = useCallback((incoming: readonly PromptFile[]) => {
    const latest = active.current;
    const types = latest.accept?.trim();
    if (latest.disabled || !types || incoming.length === 0) return;
    const choices = incoming.map((file) => ({
      file,
      name: file.name,
      type: file.type ?? '',
      size:
        file.size !== undefined && file.size >= 0 && Number.isSafeInteger(file.size)
          ? file.size
          : Infinity,
    }));
    setFileBatch(({ files }) => {
      const { accepted, rejected } = selectAttachments(
        choices,
        types,
        files.length,
        latest.maxFiles,
        latest.maxSize,
      );
      return {
        files: files.concat(accepted.map(({ file }) => file)),
        feedback: promptFileFeedback(rejected, {
          type: latest.fileTypeMessage,
          size: latest.fileSizeMessage,
          count: latest.fileCountMessage,
        }),
      };
    });
  }, []);
  useImperativeHandle(attachmentRef, () => ({ addAttachments }), [addAttachments]);

  useInsertionEffect(() => {
    active.current = {
      accept,
      disabled,
      maxFiles,
      maxSize,
      signature,
      fileTypeMessage: typeMessage,
      fileSizeMessage: sizeMessage,
      fileCountMessage: countMessage,
    };
    if (disabled || !permitted) picker.current = undefined;
    if (disabled || request.current?.draft !== text || request.current.triggers !== signature)
      request.current = undefined;
  }, [
    accept,
    countMessage,
    disabled,
    sizeMessage,
    typeMessage,
    maxFiles,
    maxSize,
    permitted,
    signature,
    text,
  ]);

  useInsertionEffect(
    () => () => {
      picker.current = undefined;
      request.current = undefined;
    },
    [],
  );

  useInsertionEffect(() => {
    sent.current = false;
  });

  const pendingMessage = busyBar
    ? localized('busyMessage', busyMessage ?? '')
    : localized('writingMessage', writingMessage);
  // The bar keeps one message from submission through streaming, so it is spoken once.
  useFeedbackAnnouncement(pendingMessage, false, stopping);
  const stopControl = useRef<OverlayFocusTarget | null>(null);
  const stopFocused = useRef(false);
  const fieldFocused = useRef(false);
  const wasBusyBar = useRef(busyBar);
  useEffect(() => {
    if (busyBar === wasBusyBar.current) return;
    wasBusyBar.current = busyBar;
    // The editor hides in the bar layout: hand focus to Stop, and take it back afterwards.
    if (busyBar) {
      if (fieldFocused.current) focusOverlayTarget(stopControl.current);
    } else if (stopFocused.current && !disabled) {
      focusOverlayField(input.current);
    }
    stopFocused.current = false;
  }, [busyBar, disabled]);
  useEffect(() => {
    if (permitted && fileBatch.feedback) announceFeedback(fileBatch.feedback, false);
  }, [fileBatch, permitted]);
  useFeedbackAnnouncement(
    results
      ? localized('mentionResultsLabel', mentionResultsLabel).replaceAll(
          '{list}',
          () => results.request.label,
        )
      : '',
    false,
    Boolean(results),
  );

  function closeResults() {
    request.current = undefined;
    setSuggestions(undefined);
  }

  function clearFiles() {
    picker.current = undefined;
    setFileBatch(emptyAttachments);
  }

  const field = useKiFormField({
    name: name ?? '',
    label,
    value: text,
    disabled,
    layoutTarget: enclosure,
    reset: () => {
      closeResults();
      clearFiles();
      setSelection(undefined);
      nativeSelection.current = undefined;
      setDraft({ text: provided.value ? text : initialText.current, tokens: [] });
    },
  });

  function changeDraft(next: string, nextRanges: MentionRange[]) {
    setDraft({ text: next, tokens: nextRanges });
    if (next !== text) onInput?.({ value: next });
  }

  function suggest(next: string, caret: number, nextRanges: MentionRange[]) {
    closeResults();
    if (!onKiSuggest) return;
    const query = findMention(
      next,
      caret,
      triggerList.map(({ char }) => char),
      nextRanges,
    );
    const trigger = query && triggerList.find(({ char }) => char === query.trigger);
    if (!query || !trigger) return;
    const pending = { query, label: trigger.label, draft: next, caret, triggers: signature };
    request.current = pending;
    onKiSuggest({
      trigger: query.trigger,
      query: query.query,
      ...(trigger.source === undefined ? {} : { source: trigger.source }),
      respond: (items) => {
        if (
          request.current === pending &&
          !active.current.disabled &&
          active.current.signature === pending.triggers
        )
          setSuggestions({ request: pending, items: [...items] });
      },
    });
  }

  function edit(next: string) {
    if (disabled || next === text) return;
    const change = editedRange(text, next, nativeSelection.current);
    const [start, end] = expandMentionRange(ranges, change.start, change.end);
    const inserted = next.slice(change.start, change.start + change.insertedLength);
    const edited = text.slice(0, start) + inserted + text.slice(end);
    const nextRanges = updateMentionRanges(ranges, start, end, inserted.length);
    const caret = start + inserted.length;
    const removed = ranges.find((token) => token.start < end && token.end > start);
    if (edited !== next) {
      setSelection({ start: caret, end: caret });
      if (removed)
        announceFeedback(
          localized('mentionRemovedLabel', mentionRemovedLabel).replaceAll(
            '{label}',
            () => removed.label,
          ),
          false,
        );
    }
    nativeSelection.current = { text: edited, start: caret, end: caret };
    changeDraft(edited, nextRanges);
    suggest(edited, caret, nextRanges);
  }

  function insert(item: KiPromptMentionSuggestion) {
    if (!results || request.current !== results.request || disabled) return;
    const { start, end, trigger } = results.request.query;
    const inserted = trigger + item.label.replace(/[\r\n]+/gu, ' ');
    const caret = start + inserted.length;
    const nextRanges = updateMentionRanges(ranges, start, end, inserted.length);
    nextRanges.push({ id: item.id, label: item.label, kind: item.kind, start, end: caret });
    nextRanges.sort((first, second) => first.start - second.start);
    closeResults();
    const updated = text.slice(0, start) + inserted + text.slice(end);
    nativeSelection.current = { text: updated, start: caret, end: caret };
    changeDraft(updated, nextRanges);
    setSelection({ start: caret, end: caret });
    announceFeedback(
      localized('mentionAddedLabel', mentionAddedLabel).replaceAll('{label}', () => item.label),
      false,
    );
    input.current?.focus();
  }

  async function attach() {
    if (!pickAttachments || disabled || !permitted || picker.current) return;
    const ticket = {};
    picker.current = ticket;
    try {
      const picked = await pickAttachments({ accept: accept?.trim() ?? '', maxFiles, maxSize });
      if (picker.current === ticket) addAttachments(picked);
    } catch {
      // The host owns picker cancellation and platform errors.
    } finally {
      if (picker.current === ticket) picker.current = undefined;
    }
  }

  function send() {
    if (!canSend || sent.current) return;
    sent.current = true;
    const mentionTokens = ranges.map(({ id, kind, label }) => ({ id, kind, label }));
    onKiSubmit?.({
      text,
      files: [...files],
      ...(mentionTokens.length > 0 ? { tokens: mentionTokens } : {}),
    });
    closeResults();
    clearFiles();
    nativeSelection.current = undefined;
    changeDraft('', []);
    input.current?.focus();
  }

  const surface = tokens['ki-prompt-input-bg'];
  const ink = tokens['ki-prompt-input-fg'];
  const zero = tokens['ki-layout-spacing-zero'];
  const gap = tokens['ki-prompt-input-action-gap'];
  const padding = tokens['ki-prompt-input-padding'];
  const borderWidth = tokens['ki-prompt-input-border-width'];
  const frameHeight =
    bodyHeight === undefined ? undefined : bodyHeight + 2 * (padding + borderWidth);
  const radius = tokens['ki-prompt-input-radius'];
  const textStyle = { ...typography['body-1'], color: ink };
  const editorPad = tokens['ki-prompt-input-editor-padding-block'];
  const minimum = Math.max(
    tokens['ki-prompt-input-min-height'],
    textStyle.lineHeight * fontScale + 2 * editorPad,
  );
  const maximum = Math.max(minimum, tokens['ki-prompt-input-max-height']);
  const measuredHeight =
    naturalHeight ?? (contentSize?.text === text ? contentSize.height : minimum);
  const editorHeight = Math.max(minimum, Math.min(maximum, measuredHeight));
  const editorStyle = {
    ...textStyle,
    direction,
    paddingHorizontal: tokens['ki-prompt-input-editor-padding-inline'],
    paddingVertical: editorPad,
    textAlignVertical: 'top' as const,
    writingDirection: direction,
  };
  const action = stopping ? 'stop' : 'send';
  const actionDisabled = stopping ? disabled : !canSend;
  const actionState = actionDisabled ? 'disabled' : 'rest';
  const actionFill = tokens[`ki-prompt-input-${action}-${actionState}-bg`];
  const actionInk = tokens[`ki-prompt-input-${action}-${actionState}-fg`];
  const sendPaint = {
    fill: actionFill,
    ink: actionInk,
    pressedFill: tokens[`ki-prompt-input-${action}-active-bg`],
    pressedInk: tokens[`ki-prompt-input-${action}-active-fg`],
    ...(!reducedMotion && { pressedScale: tokens['ki-motion-scale-pressed'] }),
  };
  const ring = focused
    ? separatorPaint(
        zero,
        radius,
        tokens['ki-prompt-input-focus-ring-width'],
        formInk(tokens, tokens['ki-prompt-input-focus-ring-color'], [
          surface,
          tokens['ki-surface-s0'],
        ]),
      )
    : undefined;
  const actionPaint = { fill: surface, ink: formInk(tokens, ink, surface) };
  const keyboardSend = shouldSubmit(
    {
      key: 'Enter',
      isComposing: false,
      repeat: false,
      altKey: false,
      shiftKey: false,
      ctrlKey: false,
      metaKey: false,
    },
    submitOn,
  );
  const glyph = (glyphName: string, color: string) => (
    <DecorativeGlyph
      name={glyphName}
      size={tokens['ki-glyph-size-sm']}
      ink={color}
      strokeWidth={tokens['ki-glyph-stroke-width']}
    />
  );
  function dismiss() {
    closeResults();
    input.current?.focus();
  }
  useOverlayEscape(Boolean(results), dismiss);

  const body = (
    <View
      onLayout={({ nativeEvent }) => {
        setBodyHeight(nativeEvent.layout.height);
      }}
      style={{ gap, flexShrink: 0 }}
    >
      {top != null && (
        <View
          importantForAccessibility={disabled ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={disabled}
          pointerEvents={disabled ? 'none' : 'auto'}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap, minWidth: zero }}
        >
          {nativeContent(top, textStyle)}
        </View>
      )}
      {permitted && !busyBar && (files.length > 0 || attachments != null) && (
        <View role="list" style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
          <NavigationName label={localized('attachmentsLabel', attachmentsLabel)} role="group" />
          {files.map((file, index) => (
            <CompositeAction
              key={`${file.uri}:${String(index)}`}
              label={`${localized('removeLabel', removeLabel)} ${file.name}`}
              disabled={disabled}
              paint={actionPaint}
              onActivate={() => {
                setFileBatch(({ files }) => ({
                  files: files.filter((_, position) => position !== index),
                  feedback: '',
                }));
                input.current?.focus();
              }}
            >
              {(color) => (
                <>
                  <Text style={{ ...textStyle, color, flexShrink: 1 }}>{file.name}</Text>
                  {glyph('x', color)}
                </>
              )}
            </CompositeAction>
          ))}
          {nativeContent(attachments, textStyle)}
        </View>
      )}
      {/* Reserve the editor's height without letting draft text set the flex line's width. */}
      <View
        style={{ height: editorHeight, display: busyBar ? 'none' : 'flex', overflow: 'hidden' }}
      >
        {/* Measure unbounded native text at the same width, even before TextInput reports
            content size. The mirror also supplies the placeholder and range decorations. */}
        <Text
          testID="kimen-prompt-input-mirror"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          textBreakStrategy="simple"
          lineBreakStrategyIOS="none"
          onLayout={({ nativeEvent }) => {
            setNaturalHeight(nativeEvent.layout.height);
          }}
          style={{
            ...editorStyle,
            color: text ? tokens['ki-text-none'] : tokens['ki-prompt-input-placeholder-fg'],
            opacity: text && !ranges.length ? zero : undefined,
            position: 'absolute',
            top: zero,
            start: zero,
            end: zero,
            transform: [{ translateY: measuredHeight > maximum ? -scrollOffset : zero }],
          }}
        >
          {ranges.length
            ? ranges.map((range, index) => (
                <Text key={range.start}>
                  {text.slice(ranges[index - 1]?.end ?? 0, range.start)}
                  <Text
                    style={{
                      // Inline native text spans support a colored decoration but no box outline.
                      backgroundColor:
                        text[range.start] === '/' ? undefined : tokens['ki-prompt-input-token-bg'],
                      textDecorationLine: text[range.start] === '/' ? 'underline' : undefined,
                      textDecorationColor: tokens['ki-prompt-input-token-outline'],
                    }}
                  >
                    {text.slice(range.start, range.end)}
                  </Text>
                  {index === ranges.length - 1 ? text.slice(range.end) : null}
                </Text>
              ))
            : text || placeholder}
          {text.endsWith('\n') ? String.fromCodePoint(0x200b) : null}
        </Text>
        <TextInput
          ref={input}
          accessibilityLabel={label}
          accessibilityState={{ disabled, expanded: Boolean(results) }}
          placeholder={placeholder}
          placeholderTextColor={tokens['ki-text-none']}
          multiline
          textBreakStrategy="simple"
          lineBreakStrategyIOS="none"
          editable={!disabled}
          value={text}
          selection={selection}
          scrollEnabled={measuredHeight > maximum}
          onScroll={({ nativeEvent }) => {
            setScrollOffset(Math.max(zero, nativeEvent.contentOffset.y));
          }}
          submitBehavior={keyboardSend ? 'submit' : 'newline'}
          onChangeText={edit}
          onSelectionChange={({ nativeEvent }) => {
            const { start, end } = nativeEvent.selection;
            nativeSelection.current = { text, start, end };
            if (selection) setSelection(undefined);
            const pending = request.current;
            if (pending && (start !== end || end !== pending.caret)) closeResults();
          }}
          onFocus={() => {
            setFocused(true);
            fieldFocused.current = true;
          }}
          onBlur={() => {
            setFocused(false);
            if (!busyBar) fieldFocused.current = false;
          }}
          onSubmitEditing={() => {
            if (keyboardSend && !results) send();
          }}
          onContentSizeChange={({ nativeEvent }) => {
            setContentSize({ text, height: nativeEvent.contentSize.height });
          }}
          style={{
            ...editorStyle,
            minWidth: zero,
            height: editorHeight,
            position: 'absolute',
            top: zero,
            start: zero,
            end: zero,
          }}
        />
      </View>
      {results && (
        <View role="list" style={{ gap }}>
          <NavigationName label={results.request.label} role="group" />
          {results.items.map((item) => (
            <CompositeAction
              key={item.id}
              label={item.label}
              accessibilityRole="option"
              paint={actionPaint}
              onActivate={() => {
                insert(item);
              }}
            >
              {(color) => <Text style={{ ...textStyle, color, flexShrink: 1 }}>{item.label}</Text>}
            </CompositeAction>
          ))}
          <CompositeAction label={closeText} paint={actionPaint} onActivate={dismiss}>
            {(color) => <Text style={{ ...textStyle, color }}>{closeText}</Text>}
          </CompositeAction>
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap }}>
        {permitted && pickAttachments && !busyBar && (
          <CompositeAction
            label={localized('attachLabel', attachLabel)}
            paint={actionPaint}
            disabled={disabled}
            onActivate={() => {
              void attach();
            }}
          >
            {(color) => glyph('paperclip', color)}
          </CompositeAction>
        )}
        <View
          importantForAccessibility={disabled ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={disabled}
          pointerEvents={disabled ? 'none' : 'auto'}
          style={{
            flex: 1,
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap,
            minWidth: zero,
            display: busyBar ? 'none' : 'flex',
          }}
        >
          {nativeContent(tools, textStyle)}
        </View>
        {stopping && (
          <Text
            role="status"
            style={{
              ...textStyle,
              color: tokens['ki-prompt-input-placeholder-fg'],
              flexShrink: 1,
              ...(busyBar ? { flexGrow: 1 } : {}),
            }}
          >
            {pendingMessage}
          </Text>
        )}
        <CompositeAction
          label={stopping ? localized('stopLabel', stopLabel) : localized('sendLabel', sendLabel)}
          paint={sendPaint}
          radius={tokens['ki-prompt-input-action-radius']}
          style={{
            borderWidth: tokens['ki-outline-hairline-width'],
            borderColor: tokens[`ki-prompt-input-${action}-${actionState}-border`],
          }}
          disabled={actionDisabled}
          controlRef={stopControl}
          onFocus={() => {
            stopFocused.current = true;
          }}
          onBlur={() => {
            stopFocused.current = false;
          }}
          onActivate={
            stopping
              ? () => {
                  if (disabled) return;
                  onKiStop?.();
                  if (!busyBar) input.current?.focus();
                }
              : send
          }
        >
          {(color) => glyph(stopping ? 'square' : 'arrow-up', color)}
        </CompositeAction>
      </View>
      {!!fileFeedback && (
        <Text
          role="status"
          style={{
            ...textStyle,
            color: tokens['ki-prompt-input-feedback-fg'],
            backgroundColor: tokens['ki-prompt-input-feedback-bg'],
          }}
        >
          {fileFeedback}
        </Text>
      )}
      <FieldMessage error={field.error} />
    </View>
  );

  return (
    <View
      ref={enclosure}
      testID={options.testID ?? 'kimen-prompt-input'}
      onAccessibilityEscape={results ? dismiss : undefined}
      onLayout={field.onLayout}
      style={{
        direction,
        backgroundColor: surface,
        borderColor: formInk(tokens, tokens['ki-prompt-input-border'], [
          surface,
          tokens['ki-surface-s0'],
        ]),
        borderWidth,
        borderRadius: radius,
        boxShadow: ring?.boxShadow,
        padding,
        // Once the body has a height, flex can distribute width in a row.
        minHeight: frameHeight,
        maxHeight: frameHeight,
        flexBasis:
          frameHeight === undefined ? undefined : tokens['ki-layout-touch-target'] + 2 * padding,
        flexGrow: frameHeight === undefined ? undefined : 1,
        flexShrink: 1,
        minWidth: zero,
      }}
    >
      {ring?.border && <View pointerEvents="none" style={ring.border} />}
      {body}
    </View>
  );
}
