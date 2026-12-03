import { readSchemaContent } from '#kimen-shared/ki-form-schema';
import { aggregateFormValidity } from '#kimen-shared/ki-form-validity';
import {
  lazy,
  Suspense,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentRef, ReactElement } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAnnouncement } from './activity.js';
import { formInk } from './form-contrast.js';
import { FormFocusRing } from './form-focus-ring.js';
import { NativeForm, formEntries, submittedValues } from './form-controller.js';
import type { KiNativeFormController, KiNativeFormField } from './form-controller.js';
import { schemaDraft, schemaFields } from './form-schema-model.js';
import { resolveKiFormProps } from './generated/ki-form.js';
import type { KiFormContent, KiFormProps } from './generated/ki-form.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { overlayTextRuns } from './overlay-text.js';
import { useComponentTheme } from './theme-context.js';

export { useKiForm, useKiFormField } from './form-controller.js';
export type {
  KiNativeFormController,
  KiNativeFormEntry,
  KiNativeFormEntryValue,
  KiNativeFormField,
  KiNativeFormFile,
  KiNativeFormValue,
  KiNativeFormValues,
} from './form-controller.js';
export type {
  KiFormContent,
  KiFormField,
  KiFormProps,
  KiFormResponse,
  KiFormSchema,
  Scalar,
} from './generated/ki-form.js';

const SchemaField = lazy(async () => ({
  default: (await import('./form-schema-field.js')).FormSchemaField,
}));
const measurementWaitMs = 50;

interface FieldPosition {
  readonly x: number;
  readonly y: number;
  readonly request: number;
}

interface FieldError {
  readonly id: string;
  readonly field: KiNativeFormField;
  readonly message: string;
}

export function KiForm(props: KiFormProps): ReactElement {
  const options = resolveKiFormProps(props);
  const { tokens, direction, typography } = useComponentTheme('ki-form');
  const root = useRef<ComponentRef<typeof View>>(null);
  const positions = useRef(new Map<string, FieldPosition>());
  const measurementSequence = useRef(0);
  const fields = useRef(new Map<string, () => KiNativeFormField>());
  const operation = useRef(0);
  const cancelledThrough = useRef(0);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [status, setStatus] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const pendingFocus = useRef<KiNativeFormField>(null);
  const startOperation = useCallback(() => {
    pendingFocus.current = null;
    return ++operation.current;
  }, []);
  const invalidate = useCallback(() => {
    cancelledThrough.current = startOperation();
  }, [startOperation]);
  const [draft, setDraft] = useState<{ source: KiFormProps['value']; values: KiFormContent }>({
    source: options.value,
    values: options.value ?? {},
  });
  const current = draft.source === options.value ? draft.values : (options.value ?? {});
  const register = useCallback((id: string, read: () => KiNativeFormField) => {
    fields.current.set(id, read);
    return () => {
      fields.current.delete(id);
      positions.current.delete(id);
    };
  }, []);
  const measure = useCallback((id: string, complete?: () => void) => {
    const read = fields.current.get(id);
    const field = read?.();
    const target = (field?.layoutTarget ?? field?.target)?.current;
    const container = root.current;
    if (!target || !container) {
      complete?.();
      return;
    }
    const request = ++measurementSequence.current;
    target.measureLayout(
      container,
      (x, y) => {
        // A newer request supersedes this position only after it succeeds.
        if (
          fields.current.get(id) === read &&
          request > (positions.current.get(id)?.request ?? 0)
        ) {
          positions.current.set(id, { x, y, request });
        }
        complete?.();
      },
      () => complete?.(),
    );
  }, []);
  const heading = options.heading;
  const errorMap = new Map(errors.map(({ id, message }) => [id, message]));
  useAnnouncement(errors.length > 0 ? options.errorsLabel : status);

  useLayoutEffect(() => {
    if (pendingFocus.current) focusOverlayTarget(pendingFocus.current.target?.current);
    pendingFocus.current = null;
  });
  useLayoutEffect(() => invalidate, [invalidate, options.value]);

  async function modeledFields(): Promise<[string, KiNativeFormField][]> {
    const ids = options.schema
      ? Object.keys(options.schema.properties)
      : [...fields.current.keys()];
    if (ids.length === 0) return [];

    // A wrapper can move while the local layout frames stay unchanged.
    await new Promise<void>((resolve) => {
      let pending = ids.length;
      const deadline = setTimeout(() => {
        pending = 0;
        resolve();
      }, measurementWaitMs);
      for (const id of ids) {
        measure(id, () => {
          if (pending === 0) return;
          pending -= 1;
          if (pending === 0) {
            clearTimeout(deadline);
            resolve();
          }
        });
      }
    });
    const entries: [string, KiNativeFormField][] = options.schema
      ? schemaFields(
          options.schema,
          current,
          options,
          (name) => fields.current.get(name)?.().target,
        ).map((field) => [field.name, field])
      : [...fields.current].map(([id, read]) => [id, read()]);
    // Keep an unmeasured field's registration slot until its layout arrives.
    const measured = entries.flatMap((entry) => {
      const position = positions.current.get(entry[0]);
      return position ? [{ entry, ...position }] : [];
    });
    const sign = direction === 'rtl' ? -1 : 1;
    measured.sort((a, b) => a.y - b.y || sign * (a.x - b.x));
    let index = 0;
    return entries.map((entry) =>
      positions.current.has(entry[0]) ? (measured[index++]?.entry ?? entry) : entry,
    );
  }

  function validateFields(rows: [string, KiNativeFormField][], focus: boolean, sequence: number) {
    const evaluated = rows.map(([id, field]) => {
      return { id, field, message: field.disabled ? '' : (field.validate?.() ?? '') };
    });
    const result = aggregateFormValidity(evaluated, ({ message }) => message.trim() !== '');
    if (sequence === operation.current) {
      if (focus && result.first) pendingFocus.current = result.first.field;
      setErrors(result.errors);
    }
    return result.valid;
  }

  function snapshot(rows: [string, KiNativeFormField][]) {
    return formEntries(rows.map(([, field]) => field));
  }

  function submit() {
    const sequence = startOperation();
    setStatus(undefined);
    void modeledFields().then((rows) => {
      if (sequence <= cancelledThrough.current || !validateFields(rows, true, sequence)) return;
      const entries = snapshot(rows);
      const values = submittedValues(entries);
      options.onKiSubmit?.({ values });
      if (options.schema) {
        const byName = new Map(entries);
        options.onKiRespond?.({
          action: 'accept',
          content: readSchemaContent(options.schema, (name) => byName.get(name)),
        });
      }
      setStatus(options.submittedLabel);
    });
  }

  function reset() {
    invalidate();
    setDraft({ source: options.value, values: options.value ?? {} });
    for (const read of fields.current.values()) read().reset?.();
    setErrors([]);
    setStatus(undefined);
  }

  function respond(action: 'decline' | 'cancel') {
    invalidate();
    setErrors([]);
    options.onKiRespond?.({ action });
    setStatus(action === 'decline' ? options.declinedLabel : options.cancelledLabel);
  }

  const controller: KiNativeFormController = {
    submit,
    reset,
    validate: async (focus = true) => {
      const sequence = startOperation();
      return validateFields(await modeledFields(), focus, sequence);
    },
    getFormData: async () => {
      startOperation();
      return snapshot(await modeledFields());
    },
  };
  useImperativeHandle(options.formRef, () => controller);

  function button(key: string, label: string, action: () => void, primary = false) {
    const target = tokens['ki-control-size-touch'];
    return (
      <Pressable
        key={key}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={action}
        onAccessibilityTap={action}
        onFocus={() => {
          setFocused(key);
        }}
        onBlur={() => {
          setFocused(undefined);
        }}
        style={({ pressed }) => ({
          alignSelf: 'flex-start',
          flexShrink: 1,
          minHeight: target,
          minWidth: target,
          justifyContent: 'center',
          paddingStart: tokens['ki-layout-spacing-sm'],
          paddingEnd: tokens['ki-layout-spacing-sm'],
          backgroundColor:
            tokens[
              primary
                ? pressed
                  ? 'ki-surface-primary-med-em'
                  : 'ki-surface-primary-high-em'
                : pressed
                  ? 'ki-surface-s2'
                  : 'ki-surface-s0'
            ],
          borderRadius: tokens['ki-control-radius-item'],
          borderColor: tokens['ki-outline-control'],
          borderWidth: tokens['ki-control-border-width'],
          outlineColor: focused === key && !primary ? tokens['ki-focus-ring-color'] : undefined,
          outlineWidth: focused === key && !primary ? tokens['ki-focus-ring-width'] : undefined,
          outlineOffset: focused === key && !primary ? tokens['ki-focus-ring-offset'] : undefined,
        })}
      >
        {({ pressed }) => {
          const fill = tokens[pressed ? 'ki-surface-primary-med-em' : 'ki-surface-primary-high-em'];
          const ink = primary
            ? formInk(tokens, tokens['ki-text-primary-on-primary'], fill, 4.5)
            : tokens['ki-text-high-em'];
          return (
            <>
              <Text style={{ ...typography['body-1'], color: ink }}>{label}</Text>
              {focused === key && primary && (
                <FormFocusRing tokens={tokens} radius={tokens['ki-control-radius-item']} />
              )}
            </>
          );
        }}
      </Pressable>
    );
  }

  return (
    <NativeForm.Provider value={{ controller, register, measure, invalidate, errors: errorMap }}>
      <View
        ref={root}
        collapsable={false}
        onLayout={() => {
          for (const id of fields.current.keys()) measure(id);
        }}
        role={heading ? 'form' : undefined}
        accessibilityLabel={heading}
        style={{ direction, gap: tokens['ki-form-gap'] }}
      >
        {heading && (
          <Text
            role="heading"
            style={{ ...typography['heading-2'], color: tokens['ki-text-high-em'] }}
          >
            {heading}
          </Text>
        )}
        {options.message && (
          <Text style={{ ...typography['body-1'], color: tokens['ki-text-med-em'] }}>
            {options.message}
          </Text>
        )}
        {errors.length > 0 && (
          <View role="alert" style={{ gap: tokens['ki-form-gap'] }}>
            <Text style={{ ...typography['body-1'], color: tokens['ki-text-danger-high-em'] }}>
              {options.errorsLabel}
            </Text>
            {errors.map(({ id, field, message }) =>
              button(id, `${field.label ?? field.name}: ${message}`, () => {
                focusOverlayTarget(fields.current.get(id)?.().target?.current);
              }),
            )}
          </View>
        )}
        <View
          style={{
            gap: tokens['ki-form-gap'],
            flexDirection: options.fieldGrid ? 'row' : 'column',
            flexWrap: options.fieldGrid ? 'wrap' : 'nowrap',
          }}
        >
          {options.schema ? (
            <Suspense fallback={null}>
              {Object.entries(options.schema.properties).map(([name, field]) => (
                <View
                  key={name}
                  onLayout={() => {
                    measure(name);
                  }}
                  style={{
                    flexGrow: options.fieldGrid ? 1 : undefined,
                    flexShrink: 1,
                    flexBasis: options.fieldGrid ? tokens['ki-form-field-min'] : undefined,
                  }}
                >
                  <SchemaField
                    name={name}
                    field={field}
                    required={options.schema?.required?.includes(name) ?? false}
                    requiredLabel={options.requiredFieldLabel}
                    draft={schemaDraft(current, name, field)}
                    chooseLabel={options.chooseLabel}
                    submitOnEnter={options.showActions && options.actions == null}
                    onEdit={(value) => {
                      invalidate();
                      setDraft({ source: options.value, values: { ...current, [name]: value } });
                      setErrors((previous) => previous.filter(({ field }) => field.name !== name));
                    }}
                  />
                </View>
              ))}
            </Suspense>
          ) : (
            overlayTextRuns(options.children).map((run, index) => {
              const content = typeof run === 'string' ? <Text>{run}</Text> : run.node;
              return options.fieldGrid ? (
                <View
                  key={typeof run === 'string' ? index : run.key}
                  style={{ flexGrow: 1, flexShrink: 1, flexBasis: tokens['ki-form-field-min'] }}
                >
                  {content}
                </View>
              ) : typeof run === 'string' ? (
                <Text key={index}>{run}</Text>
              ) : (
                run.node
              );
            })
          )}
        </View>
        {options.showActions && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-form-gap'] }}>
            {options.actions != null ? (
              overlayTextRuns(options.actions).map((run, index) =>
                typeof run === 'string' ? <Text key={index}>{run}</Text> : run.node,
              )
            ) : (
              <>
                {button('submit', options.submitLabel, submit, true)}
                {options.schema ? (
                  <>
                    {button('decline', options.declineLabel, () => {
                      respond('decline');
                    })}
                    {button('cancel', options.cancelLabel, () => {
                      respond('cancel');
                    })}
                  </>
                ) : (
                  button('reset', options.resetLabel, reset)
                )}
              </>
            )}
          </View>
        )}
      </View>
    </NativeForm.Provider>
  );
}
