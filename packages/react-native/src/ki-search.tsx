import { useAuthoredField, useFormDisabled } from './form-controller.js';
import '#kimen-glyph/search';
import '#kimen-glyph/x';
import { createSearchRequests, dismissSearch } from '#kimen-shared/ki-search-request';
import {
  Children,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { useAnnouncement } from './activity.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { formPressed } from './form-contrast.js';
import { FieldAffix, FieldGroupLabel } from './field-ui.js';
import { resolveKiSearchSuggestionProps } from './generated/ki-search-suggestion.js';
import { legacyElevation } from './legacy-elevation.js';
import { useLocalizer } from './locale-text.js';
import type { KiSearchSuggestionProps } from './generated/ki-search-suggestion.js';
import { resolveKiSearchProps } from './generated/ki-search.js';
import type { KiSearchProps } from './generated/ki-search.js';
import { KiSearchSuggestion } from './ki-search-suggestion.js';
import { useOverlayEscape } from './overlay-escape.js';
import { focusOverlayField } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { usePickerPresentation } from './picker-presentation.js';
import { SearchSuggestionOwner } from './search-suggestion-context.js';
import { usePointerHover } from './pointer-hover.js';
import { useComponentTheme } from './theme-context.js';
import { overlayTextRuns, plainSlotText } from './overlay-text.js';
import { singleLineInput } from './single-line-input.js';

export type { KiSearchProps, KiSearchValueDetail } from './generated/ki-search.js';

interface AcceptedRemoval {
  readonly value: string;
  readonly notify: KiSearchProps['onKiRemoveRecent'];
}

export function KiSearch(props: KiSearchProps): ReactElement {
  const options = resolveKiSearchProps(props);
  const localized = useLocalizer('ki-search');
  const fieldLabel = localized('label', options.label);
  const { tokens, typography, direction, boldText, fontScale, increasedContrast } =
    useComponentTheme('ki-search');
  const panelShadow = tokens['ki-search-view-shadow'];
  const panelElevation = legacyElevation(panelShadow);
  const { hovered, pointer } = usePointerHover();
  const { width } = useWindowDimensions();
  const fullscreen =
    options.mode === 'fullscreen' ||
    (options.mode === 'auto' && width < tokens['ki-layout-grid-fixed-breakpoint']);
  const disabled = useFormDisabled();
  const initial = useRef(options.defaultValue ?? '');
  const [query, setQuery] = useState({
    source: options.provided.value ? options.value : undefined,
    value: options.provided.value ? options.value : initial.current,
  });
  const [expanded, setExpanded] = useState({
    source: options.provided.open ? options.open : undefined,
    open: options.open,
  });
  const [focused, setFocused] = useState(false);
  const [focusedAction, setFocusedAction] = useState<'clear' | 'back'>();
  const opener = useRef<ComponentRef<typeof TextInput>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const lastEdit = useRef<{ value: string; requestId: number }>(null);
  const sequence = useRef(0);
  const [requestId, setRequestId] = useState<number>();
  const accepted = useRef<{ requestId: number; children: ReactNode }>(null);
  const handler = useRef(options.onKiInput);
  const recentHandler = useRef(options.onKiRemoveRecent);
  const didClose = useRef(false);
  const [requests] = useState(() =>
    createSearchRequests(
      (callback, delay) => {
        const timer = setTimeout(callback, delay);
        return () => {
          clearTimeout(timer);
        };
      },
      () => {
        if (lastEdit.current) handler.current?.(lastEdit.current);
      },
    ),
  );
  useEffect(() => requests.cancel, [requests]);
  useLayoutEffect(() => {
    handler.current = options.onKiInput;
    recentHandler.current = options.onKiRemoveRecent;
  }, [options.onKiInput, options.onKiRemoveRecent]);

  const valueSource = options.provided.value ? options.value : undefined;
  const openSource = options.provided.open ? options.open : undefined;
  const open = !disabled && (expanded.source === openSource ? expanded.open : options.open);
  const presentation = usePickerPresentation(open && (fullscreen ? 'fullscreen' : 'docked'));
  const value = query.source === valueSource ? query.value : options.value;
  const field = useAuthoredField({
    name: options.name,
    label: fieldLabel,
    disabled,
    target: opener,
    value,
    reset: () => {
      requests.cancel();
      lastEdit.current = null;
      setRequestId(undefined);
      setValue(valueSource ?? initial.current);
    },
  });
  useLayoutEffect(() => {
    if (query.source === valueSource) return;
    if (lastEdit.current?.value !== options.value) {
      requests.cancel();
      lastEdit.current = null;
      setRequestId(undefined);
    }
    setQuery({ source: valueSource, value: options.value });
  }, [query.source, valueSource, options.value, requests]);

  useLayoutEffect(() => {
    if (expanded.source !== openSource) setExpanded({ source: openSource, open: options.open });
  }, [expanded.source, openSource, options.open]);

  const incoming = options.suggestionsRequestId;
  const currentBatch = incoming !== undefined && incoming === requestId;
  useLayoutEffect(() => {
    if (currentBatch) accepted.current = { requestId: incoming, children: options.children };
  }, [currentBatch, incoming, options.children]);
  const children =
    incoming === undefined || currentBatch
      ? options.children
      : accepted.current?.requestId === requestId
        ? accepted.current?.children
        : undefined;
  const batch = usePickerPresentation(
    useMemo(
      () => ({ children, requestId, query, valueSource }),
      [children, requestId, query, valueSource],
    ),
  );
  const acceptsAction = () => presentation.active() && batch.active();
  const setValue = (value: string) => {
    batch.retire();
    setQuery({ source: valueSource, value });
  };
  const setOpen = (open: boolean) => {
    setExpanded({ source: openSource, open });
  };
  const suggestions: ReactNode[] = [];
  const recent: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    if (!isValidElement<KiSearchSuggestionProps>(child) || child.type !== KiSearchSuggestion)
      continue;
    const item = resolveKiSearchSuggestionProps(child.props);
    if (!plainSlotText(item.children).trim() && !item.value) continue;
    (item.recent ? recent : suggestions).push(child);
  }
  const count =
    suggestions.length === 1
      ? localized('suggestionCountSingular', options.suggestionCountSingular)
      : localized('suggestionCountPlural', options.suggestionCountPlural).replaceAll(
          '{count}',
          String(suggestions.length),
        );
  useAnnouncement(
    open ? (options.loading ? localized('loadingLabel', options.loadingLabel) : count) : undefined,
  );

  const pending = useRef<{ value: string } | 'clear'>(null);
  const [removals, setRemovals] = useState<AcceptedRemoval[]>([]);
  useLayoutEffect(() => {
    const detail = pending.current;
    pending.current = null;
    if (detail === 'clear') options.onKiClear?.();
    else if (detail) options.onKiSearch?.(detail);
  });
  useLayoutEffect(() => {
    if (!removals.length) return;
    // Keep accepted removals whose updates have not committed at this priority.
    setRemovals((items) => items.filter((item) => !removals.includes(item)));
    if (presentation.active()) {
      focusOverlayField(fullscreen ? inputRef.current : opener.current);
    }
    for (const { value, notify } of removals) notify?.({ value });
  });

  function edit(next: string) {
    const id = ++sequence.current;
    lastEdit.current = { value: next, requestId: id };
    setRequestId(id);
    setValue(next);
    setOpen(true);
    requests.queue();
  }

  function run(next: string) {
    requests.cancel();
    setValue(next);
    setOpen(true);
    pending.current = { value: next };
  }

  function dismiss() {
    if (!presentation.active()) return;
    presentation.retire();
    requests.cancel();
    setRequestId(undefined);
    didClose.current = true;
    setOpen(false);
  }

  function clear() {
    requests.cancel();
    setRequestId(undefined);
    setValue('');
    pending.current = 'clear';
  }

  function escape() {
    if (!presentation.active()) return;
    if (dismissSearch(value) === 'clear') clear();
    else dismiss();
  }

  useOverlayEscape(!fullscreen && open, escape);
  useLayoutEffect(() => {
    if (!fullscreen && !open && didClose.current) focusOverlayField(opener.current);
  }, [fullscreen, open]);

  function slot(content: ReactNode) {
    return overlayTextRuns(content).map((run, index) =>
      typeof run === 'string' ? <FieldAffix key={index}>{run}</FieldAffix> : run.node,
    );
  }

  function action(
    id: 'clear' | 'back',
    label: string,
    handler: () => void,
    glyph?: string,
    surface = tokens['ki-search-bar-bg'],
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={disabled ? undefined : handler}
        onAccessibilityTap={disabled ? undefined : handler}
        onFocus={() => {
          setFocusedAction(id);
        }}
        onBlur={() => {
          setFocusedAction(undefined);
        }}
        style={({ pressed }) => ({
          minWidth: Math.max(tokens['ki-control-size-touch'], tokens['ki-search-control-size']),
          minHeight: Math.max(tokens['ki-control-size-touch'], tokens['ki-search-control-size']),
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: tokens['ki-search-control-radius'] ?? tokens['ki-control-radius-item'],
          backgroundColor: pressed
            ? formPressed(
                tokens,
                tokens['ki-surface-transparent'],
                tokens[
                  fullscreen ? 'ki-search-modal-option-active-bg' : 'ki-search-option-active-bg'
                ],
                surface,
              )
            : undefined,
          outlineColor: focusedAction === id ? tokens['ki-focus-ring-color'] : undefined,
          outlineWidth: focusedAction === id ? tokens['ki-focus-ring-width'] : undefined,
          outlineOffset: focusedAction === id ? tokens['ki-focus-ring-offset'] : undefined,
        })}
      >
        {glyph ? (
          <DecorativeGlyph
            name={glyph}
            size={tokens['ki-search-view-control-icon-size']}
            ink={tokens['ki-search-bar-fg']}
            strokeWidth={tokens['ki-control-border-width']}
          />
        ) : (
          <Text style={{ ...typography['body-1'], color: tokens['ki-search-bar-fg'] }}>
            {label}
          </Text>
        )}
      </Pressable>
    );
  }

  const editorLineHeight = tokens['ki-search-input-line-height'] ?? typography['body-1'].lineHeight;
  const editorFontSize = Math.max(
    tokens['ki-search-input-size'],
    tokens['ki-search-input-touch-size'],
  );
  const editorPadding = tokens['ki-layout-spacing-xs'];

  function bar(modal: boolean) {
    const showHover = hovered && !focused;
    return (
      <View
        {...pointer}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: tokens['ki-search-bar-radius'],
          borderWidth: tokens['ki-search-bar-border-width'],
          borderColor: tokens[showHover ? 'ki-search-bar-hover-border' : 'ki-search-bar-border'],
          backgroundColor: focused
            ? (tokens['ki-search-bar-focus-bg'] ?? tokens['ki-search-bar-bg'])
            : ((showHover ? tokens['ki-search-bar-hover-bg'] : null) ?? tokens['ki-search-bar-bg']),
          paddingStart: tokens['ki-search-bar-padding-inline-start'],
          paddingEnd: tokens['ki-search-bar-padding-inline-end'],
          outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
          outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
          outlineOffset: focused ? tokens['ki-search-bar-focus-ring-offset'] : undefined,
        }}
      >
        {modal ? (
          action('back', localized('backLabel', options.backLabel), dismiss)
        ) : options.leading != null ? (
          slot(options.leading)
        ) : (
          <DecorativeGlyph
            name="search"
            size={tokens['ki-search-view-control-icon-size']}
            ink={tokens['ki-search-bar-fg']}
            strokeWidth={tokens['ki-control-border-width']}
          />
        )}
        <TextInput
          ref={modal ? inputRef : opener}
          onLayout={modal ? undefined : field.onLayout}
          editable={!disabled}
          focusable={!disabled}
          role="searchbox"
          accessibilityLabel={fieldLabel}
          accessibilityState={{ disabled, expanded: open, busy: options.loading }}
          accessibilityHint={open ? count : undefined}
          autoFocus={modal}
          onFocus={() => {
            if (disabled || (modal && !presentation.active())) return;
            setFocused(true);
            if (!didClose.current) setOpen(true);
            didClose.current = false;
          }}
          onBlur={() => {
            if (modal && !presentation.active()) return;
            setFocused(false);
          }}
          onChangeText={(text) => {
            if (!disabled && (!modal || presentation.active())) edit(text);
          }}
          onSubmitEditing={() => {
            if (disabled || (modal && !presentation.active())) return;
            run(value);
          }}
          returnKeyType="search"
          placeholder={options.placeholder}
          placeholderTextColor={tokens['ki-search-bar-placeholder-fg']}
          value={value}
          style={{
            ...typography['body-1'],
            flexGrow: 1,
            flexShrink: 1,
            minWidth: tokens['ki-control-size-touch'],
            minHeight: Math.max(
              tokens['ki-control-size-touch'],
              tokens[modal ? 'ki-search-modal-bar-height' : 'ki-search-bar-height'],
              Math.max(editorLineHeight, editorFontSize) * fontScale + editorPadding * 2,
            ),
            paddingVertical: editorPadding,
            paddingStart: tokens['ki-search-input-padding-inline'],
            paddingEnd: tokens['ki-search-input-padding-inline'],
            fontSize: editorFontSize,
            lineHeight: editorLineHeight,
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : (tokens['ki-search-input-weight'] ?? typography['body-1'].fontWeight),
            color: tokens['ki-search-bar-fg'],
            ...singleLineInput(),
          }}
        />
        {value !== '' &&
          action(
            'clear',
            localized('clearLabel', options.clearLabel),
            () => {
              if (!modal || presentation.active()) clear();
            },
            'x',
          )}
        {!modal && slot(options.trailing)}
      </View>
    );
  }

  function content() {
    return (
      <SearchSuggestionOwner.Provider
        value={{
          query: value,
          fullscreen,
          highlight: options.highlight,
          removeLabel: localized('removeRecentLabel', options.removeRecentLabel),
          run: (selected) => {
            if (acceptsAction()) run(selected);
          },
          acceptRemoval: (removed) => {
            if (!acceptsAction()) return false;
            // The owner delivers accepted removals even when the row unmounts on a query edit.
            const removal = { value: removed, notify: recentHandler.current };
            setRemovals((items) => [...items, removal]);
            return true;
          },
        }}
      >
        {options.loading && (
          <Text style={{ ...typography['body-1'], color: tokens['ki-search-view-fg'] }}>
            {localized('loadingLabel', options.loadingLabel)}
          </Text>
        )}
        {suggestions.length > 0 && (
          <View
            role="list"
            accessibilityLabel={localized('suggestionsLabel', options.suggestionsLabel)}
          >
            {suggestions}
          </View>
        )}
        {recent.length > 0 && (
          <View>
            <FieldGroupLabel
              role="group"
              label={localized('recentLabel', options.recentLabel)}
              hidden={false}
              disabled={false}
              style={{
                ...typography['caption-2'],
                fontFamily: tokens['ki-search-group-heading-family'],
                fontWeight:
                  tokens[
                    boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-medium'
                  ],
                color: tokens['ki-search-view-supporting-fg'],
                paddingTop: tokens['ki-layout-spacing-md'],
                paddingStart: tokens['ki-layout-spacing-3xl'],
                paddingEnd: tokens['ki-layout-spacing-3xl'],
              }}
            />
            {recent}
          </View>
        )}
        {slot(options.results)}
      </SearchSuggestionOwner.Provider>
    );
  }

  return (
    <View
      testID={options.testID}
      role="region"
      accessibilityLabel={fieldLabel}
      onAccessibilityEscape={!fullscreen && open ? escape : undefined}
      style={{ direction, gap: tokens['ki-search-view-gap'] }}
    >
      {bar(false)}
      {!fullscreen && open && (
        <View
          style={{
            paddingStart: tokens['ki-search-view-padding-inline'],
            paddingEnd: tokens['ki-search-view-padding-inline'],
            backgroundColor: tokens['ki-search-view-bg'],
            borderRadius: tokens['ki-search-view-radius'],
            borderColor: tokens[increasedContrast ? 'ki-outline-control' : 'ki-search-view-border'],
            elevation: panelElevation,
            boxShadow:
              Platform.OS === 'android' && Platform.Version < 28 ? undefined : [...panelShadow],
            borderWidth: tokens['ki-search-view-border-width'],
          }}
        >
          {content()}
          {action(
            'back',
            localized('backLabel', options.backLabel),
            dismiss,
            undefined,
            tokens['ki-search-view-bg'],
          )}
        </View>
      )}
      {fullscreen && (
        <OverlayModal
          present={open}
          interactive={open}
          onEscape={escape}
          openerRef={opener}
          label={fieldLabel}
          initialFocus={() => {
            focusOverlayField(inputRef.current);
          }}
        >
          {(_entry, panel) => (
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <View ref={panel} style={{ flex: 1, backgroundColor: tokens['ki-search-modal-bg'] }}>
                {bar(true)}
                <ScrollView keyboardShouldPersistTaps="handled">{content()}</ScrollView>
              </View>
            </KeyboardAvoidingView>
          )}
        </OverlayModal>
      )}
    </View>
  );
}
