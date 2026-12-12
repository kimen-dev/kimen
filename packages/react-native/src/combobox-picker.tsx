import { labelMatcher } from '#kimen-shared/ki-combobox-options';
import { useLayoutEffect } from 'react';
import type { ReactNode } from 'react';
import { Platform, Text } from 'react-native';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { PickerModal } from './picker-modal.js';
import { ChoiceRow } from './choice-row.js';
import type { resolveKiComboboxProps } from './generated/ki-combobox.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export interface ComboChoice {
  id: string;
  label: string;
  value: string;
  disabled?: boolean;
  description?: string | undefined;
  leading?: ReactNode;
  match?: readonly [number, number];
  name?: string | undefined;
  caption?: string | undefined;
  content?: ReactNode;
  hideCaption?: boolean;
}

export function ComboboxPicker({
  choices,
  options,
  query,
  selected,
  choose,
  open,
  opener,
  editor,
  dismiss,
  header,
  onMount,
}: {
  choices: readonly ComboChoice[];
  options: ReturnType<typeof resolveKiComboboxProps>;
  query: string;
  selected: readonly string[];
  choose: (choice: ComboChoice) => void;
  open: boolean;
  opener: OverlayOpenerRef;
  editor: OverlayOpenerRef;
  dismiss: () => void;
  header: ReactNode;
  onMount: (ready: boolean) => void;
}) {
  const { typography, tokens } = useComponentTheme('ki-combobox');
  const localized = useLocalizer('ki-combobox');
  const matchCaption = labelMatcher(query, options.filter);
  useLayoutEffect(() => {
    onMount(true);
  }, [onMount]);
  return (
    <PickerModal
      open={open}
      label={options.label}
      closeLabel={localized('closeLabel', options.closeLabel)}
      opener={opener}
      initialFocus={editor}
      onClose={dismiss}
      header={header}
      panelStyle={{
        backgroundColor: tokens['ki-combobox-listbox-bg'],
        borderColor: tokens['ki-combobox-listbox-border'],
        borderWidth: tokens['ki-control-border-width'],
        boxShadow:
          Platform.OS === 'android' && Platform.Version < 28
            ? undefined
            : [...tokens['ki-combobox-listbox-shadow']],
      }}
      listStyle={{ maxHeight: tokens['ki-combobox-listbox-max-block-size'] }}
    >
      {choices.length === 0 && (
        <Text style={{ ...typography['body-1'], color: tokens['ki-combobox-listbox-fg'] }}>
          {options.loading
            ? localized('loadingLabel', options.loadingLabel)
            : localized('emptyLabel', options.emptyLabel)}
        </Text>
      )}
      {choices.map((choice, index) => {
        const caption = choice.caption ?? choice.label;
        const [start, end] = (caption === choice.label ? choice.match : matchCaption(caption)) ?? [
          0, 0,
        ];
        return (
          <ChoiceRow
            key={choice.id}
            label={
              choice.hideCaption
                ? `${options.label} ${String(index + 1)}`
                : choice.id === 'custom'
                  ? choice.label
                  : choice.name
            }
            hideCaption={choice.hideCaption}
            description={choice.description}
            leading={choice.leading}
            selected={selected.includes(choice.value)}
            surface={tokens['ki-combobox-listbox-bg']}
            pressedFill={tokens['ki-combobox-option-active-bg']}
            selectedFill={tokens['ki-combobox-option-selected-bg']}
            selectedInk={tokens['ki-combobox-option-selected-fg']}
            disabled={choice.disabled ?? false}
            onActivate={() => {
              choose(choice);
            }}
          >
            {choice.content ?? (
              <>
                {caption.slice(0, start)}
                <Text style={{ color: tokens['ki-combobox-match-fg'] }}>
                  {caption.slice(start, end)}
                </Text>
                {caption.slice(end)}
              </>
            )}
          </ChoiceRow>
        );
      })}
    </PickerModal>
  );
}
