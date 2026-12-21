import '#kimen-glyph/calendar';
import {
  calendarLocale,
  formatValue,
  isoDate,
  normalizeValue,
  parseEntry,
  supportedCalendarLocale,
  todayDate,
} from '#kimen-shared/ki-date-picker-dates';
import {
  calendarDraft,
  completedDateDraft,
  pickDate,
} from '#kimen-shared/ki-date-picker-selection';
import { useRef, useState } from 'react';
import type { ComponentRef, ReactElement } from 'react';
import { useWindowDimensions } from 'react-native';
import type { ScrollView } from 'react-native';
import { DatePickerCalendar } from './date-picker-calendar.js';
import { useFormDisabled } from './form-controller.js';
import { fieldHint } from './field-ui.js';
import { resolveKiDatePickerProps } from './generated/ki-date-picker.js';
import type { KiDatePickerProps } from './generated/ki-date-picker.js';
import { markInteractive } from './interactive-mark.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { PickerChoice } from './picker-choice.js';
import { PickerField } from './picker-field.js';
import { usePickerField } from './picker-field-state.js';
import { PickerModal } from './picker-modal.js';
import { usePickerPresentation } from './picker-presentation.js';
import { useLocalizer } from './locale-text.js';
import { useComponentTheme } from './theme-context.js';

export type { DatePickerChangeDetail, KiDatePickerProps } from './generated/ki-date-picker.js';

interface CalendarSession {
  active: string;
  draft: string;
}

function revealDay(
  scroll: ComponentRef<typeof ScrollView> | null,
  target: OverlayFocusTarget,
  horizontal: boolean,
  isCurrent: () => boolean,
  done: () => void,
): void {
  const content = scroll?.getInnerViewRef();
  if (!scroll || !content) {
    done();
    return;
  }
  target.measureLayout(
    content,
    (x, y) => {
      if (!isCurrent()) return;
      scroll.scrollTo({ x: horizontal ? x : 0, y: horizontal ? 0 : y, animated: false });
      done();
    },
    done,
  );
}

const {
  cancelLabel: defaultCancelLabel,
  applyLabel: defaultApplyLabel,
  invalidDateLabel: defaultInvalidDateLabel,
} = resolveKiDatePickerProps({ label: '' });

/** Collects a date or range with localized entry and a native calendar. */
export function KiDatePicker(props: KiDatePickerProps): ReactElement {
  const resolved = resolveKiDatePickerProps(props);
  const text = useLocalizer('ki-date-picker');
  const options = {
    ...resolved,
    disabled: useFormDisabled(resolved.disabled),
    applyLabel: text('applyLabel', resolved.applyLabel),
    cancelLabel: text('cancelLabel', resolved.cancelLabel),
    changeLabel: text('changeLabel', resolved.changeLabel),
    chooseLabel: text('chooseLabel', resolved.chooseLabel),
    invalidDateLabel: text('invalidDateLabel', resolved.invalidDateLabel),
    nextMonthLabel: text('nextMonthLabel', resolved.nextMonthLabel),
    previousMonthLabel: text('previousMonthLabel', resolved.previousMonthLabel),
  };
  const { tokens } = useComponentTheme('ki-date-picker', 'ki-input');
  const { width } = useWindowDimensions();
  const daySize = Math.max(tokens['ki-control-size-touch'], tokens['ki-date-picker-day-size']);
  const defaultPadding = tokens['ki-layout-spacing-sm'];
  const defaultMargin = tokens['ki-layout-spacing-md'];
  const remaining = Math.max(0, width - 7 * daySize);
  const padding = Math.min(defaultPadding, remaining / 2);
  const margin = Math.min(defaultMargin, remaining / 2 - padding);
  const columnGap = Math.min(
    tokens['ki-layout-spacing-xs'],
    (remaining - 2 * (margin + padding)) / 6,
  );
  const opener = useRef<OverlayFocusTarget>(null);
  const shell = useRef<OverlayFocusTarget>(null);
  const initial = useRef<OverlayFocusTarget>(null);
  const grid = useRef<ComponentRef<typeof ScrollView>>(null);
  const [session, setSession] = useState<CalendarSession>();
  const supported = supportedCalendarLocale(options.locale);
  const locale = supported ?? calendarLocale();
  const bounds = [isoDate(options.min), isoDate(options.max)] as const;
  const normalize = (value: string) => normalizeValue(value, options.mode, ...bounds);
  const field = usePickerField(
    options,
    {
      invalid:
        fieldHint(options.invalidDateLabel) ?? text('invalidDateLabel', defaultInvalidDateLabel),
      normalize,
      parse: (entry) => parseEntry(entry, options.mode, locale, ...bounds),
      format: (value) => {
        const normalized = normalize(value);
        return normalized === undefined ? value : formatValue(normalized, locale);
      },
    },
    () => {
      setSession(undefined);
    },
  );
  const origin = JSON.stringify([field.value, options.mode, ...bounds, options.locale]);
  const [previous, setPrevious] = useState(origin);
  if (previous !== origin) {
    setPrevious(origin);
    if (session) setSession(calendarDraft(field.normalized, todayDate(), ...bounds));
  }
  if (options.disabled && session) setSession(undefined);

  const present = session !== undefined && !options.disabled;
  const presentation = usePickerPresentation(present);
  const complete = completedDateDraft(session?.draft, options.mode);
  const triggerLabel = field.normalized
    ? options.changeLabel.replaceAll('{date}', () => formatValue(field.normalized ?? '', locale))
    : options.chooseLabel;

  function dismiss() {
    if (!presentation.active()) return false;
    presentation.retire();
    setSession(undefined);
    return true;
  }
  function apply(value: string) {
    if (dismiss()) field.commit(value);
  }
  function select(date: string) {
    if (!session || !presentation.active()) return;
    const draft = pickDate(date, session.draft, options.mode, ...bounds);
    if (draft === undefined) return;
    const committed = options.confirm ? undefined : completedDateDraft(draft, options.mode);
    if (committed === undefined) setSession({ active: date, draft });
    else apply(committed);
  }

  return (
    <>
      <PickerField
        testID={options.testID}
        label={options.label}
        labelHidden={options.labelHidden}
        triggerLabel={triggerLabel}
        help={options.helpText}
        error={field.error}
        disabled={options.disabled}
        expanded={present}
        text={field.text}
        glyph="calendar"
        opener={opener}
        shell={shell}
        target={field.target}
        editor={field.editor}
        onLayout={field.onLayout}
        onEdit={field.edit}
        onOpen={() => {
          setSession(calendarDraft(field.normalized, todayDate(), ...bounds));
        }}
        onBlur={() => {
          if (!present) field.commitText();
        }}
      />
      <PickerModal
        open={present}
        label={options.chooseLabel}
        closeLabel={options.cancelLabel}
        opener={opener}
        anchor={shell}
        minWidth={7 * daySize + 6 * columnGap + 2 * padding}
        panelStyle={{
          marginStart: margin,
          marginEnd: margin,
          paddingStart: padding,
          paddingEnd: padding,
        }}
        initialFocus={initial}
        focusInitial={(target, list) => {
          const isCurrent = () => initial.current === target;
          if (!isCurrent()) {
            focusOverlayTarget(target);
            return;
          }
          revealDay(list, target, false, isCurrent, () => {
            if (!isCurrent()) return;
            revealDay(grid.current, target, true, isCurrent, () => {
              if (isCurrent()) focusOverlayTarget(target);
            });
          });
        }}
        onClose={dismiss}
        closeAction={(target) => (
          <PickerChoice
            label={options.cancelLabel}
            fallbackName={text('cancelLabel', defaultCancelLabel)}
            target={target}
            onSelect={dismiss}
          />
        )}
      >
        {present && (
          <>
            <DatePickerCalendar
              initialFocus={initial}
              gridRef={grid}
              columnGap={columnGap}
              locale={locale}
              localeSource={supported ? (options.locale ?? supported) : locale}
              firstDayOfWeek={options.firstDayOfWeek}
              active={session.active}
              draft={session.draft}
              min={bounds[0]}
              max={bounds[1]}
              previousLabel={options.previousMonthLabel}
              nextLabel={options.nextMonthLabel}
              onNavigate={(active) => {
                setSession({ ...session, active });
              }}
              onSelect={select}
            />
            {options.confirm && (
              <PickerChoice
                label={options.applyLabel}
                fallbackName={text('applyLabel', defaultApplyLabel)}
                disabled={complete === undefined}
                onSelect={() => {
                  if (complete !== undefined) apply(complete);
                }}
              />
            )}
          </>
        )}
      </PickerModal>
    </>
  );
}
markInteractive(KiDatePicker);
