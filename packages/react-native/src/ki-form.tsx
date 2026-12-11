import { readSchemaContent } from '#kimen-shared/ki-form-schema';
import { aggregateFormValidity } from '#kimen-shared/ki-form-validity';
import {
  lazy,
  use,
  Suspense,
  useCallback,
  useImperativeHandle,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAnnouncement } from './activity.js';
import { formInk } from './form-contrast.js';
import { FormFocusRing } from './form-focus-ring.js';
import {
  compareFormPosition,
  DisabledFormFieldset,
  FormOrder,
  FormSubmitRequest,
  NativeForm,
  formEntries,
  submittedValues,
  useFormDisabled,
} from './form-controller.js';
import type {
  FormFieldRegistration,
  FormSubmitter,
  KiNativeFormEntry,
  KiNativeFormField,
} from './form-controller.js';
import {
  sameSchemaValidation,
  schemaDefinition,
  schemaDraft,
  schemaFields,
} from './form-schema-model.js';
import { resolveKiFormProps } from './generated/ki-form.js';
import type { KiFormContent, KiFormProps } from './generated/ki-form.js';
import { focusOverlayField } from './overlay-focus.js';
import { overlayTextRuns } from './overlay-text.js';
import { useLocalizer } from './locale-text.js';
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

export interface KiFormFieldsetProps {
  readonly children?: ReactNode;
  readonly disabled?: boolean;
}

/** Inherit a disabled state across the native fields and actions in this group. */
export function KiFormFieldset({ children, disabled }: KiFormFieldsetProps): ReactElement {
  const inherited = useFormDisabled(disabled);
  return (
    <DisabledFormFieldset.Provider value={inherited}>{children}</DisabledFormFieldset.Provider>
  );
}

const SchemaField = lazy(async () => ({
  default: (await import('./form-schema-field.js')).FormSchemaField,
}));
type FieldRow = [string, KiNativeFormField];

function measureField(field: KiNativeFormField, root: ComponentRef<typeof View>) {
  const view = (field.layoutTarget ?? field.target)?.current;
  if (!view) return Promise.resolve(undefined);
  return new Promise<{ x: number; y: number } | undefined>((resolve) => {
    view.measureLayout(
      root,
      (x, y) => {
        resolve({ x, y });
      },
      () => {
        resolve(undefined);
      },
    );
    // Fabric measures the current shadow tree synchronously. A detached native ref
    // can return without either callback.
    void Promise.resolve().then(() => {
      resolve(undefined);
    });
  });
}

interface FieldError {
  readonly id: string;
  readonly field: KiNativeFormField;
  readonly message: string;
}

export function KiForm(props: KiFormProps): ReactElement {
  const resolved = resolveKiFormProps(props);
  const text = useLocalizer('ki-form');
  const options = {
    ...resolved,
    cancelLabel: text('cancelLabel', resolved.cancelLabel),
    cancelledLabel: text('cancelledLabel', resolved.cancelledLabel),
    chooseLabel: text('chooseLabel', resolved.chooseLabel),
    declineLabel: text('declineLabel', resolved.declineLabel),
    declinedLabel: text('declinedLabel', resolved.declinedLabel),
    errorsLabel: text('errorsLabel', resolved.errorsLabel),
    integerLabel: text('integerLabel', resolved.integerLabel),
    maxLengthLabel: text('maxLengthLabel', resolved.maxLengthLabel),
    minLengthLabel: text('minLengthLabel', resolved.minLengthLabel),
    requiredFieldLabel: text('requiredFieldLabel', resolved.requiredFieldLabel),
    resetLabel: text('resetLabel', resolved.resetLabel),
    submitLabel: text('submitLabel', resolved.submitLabel),
    submittedLabel: text('submittedLabel', resolved.submittedLabel),
  };
  const request = use(FormSubmitRequest);
  const submitRequest = request?.target === options.formRef ? request?.submit : undefined;
  const { tokens, direction, typography } = useComponentTheme('ki-form');
  const root = useRef<ComponentRef<typeof View>>(null);
  const disabled = useFormDisabled();
  const submitters = useRef(new Map<string, () => FormSubmitter>());
  const registerSubmitter = useCallback((id: string, read: () => FormSubmitter) => {
    submitters.current.set(id, read);
    return () => {
      submitters.current.delete(id);
    };
  }, []);
  const layoutVersion = useRef(0);
  const actionVersion = useRef(0);
  const submitVersion = useRef(0);
  const fields = useRef(new Map<string, () => FormFieldRegistration>());
  const [validation, setValidation] = useState<{ version: number; errors: FieldError[] }>();
  const errors = validation?.errors ?? [];
  const [status, setStatus] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const pendingFocus = useRef<{ version: number; field: KiNativeFormField }>(null);
  const previousSchema = useRef(options.schema);
  const [draft, setDraft] = useState<{ source: KiFormProps['value']; values: KiFormContent }>({
    source: options.value,
    values: options.value ?? {},
  });
  const current = draft.source === options.value ? draft.values : (options.value ?? {});
  const committed = useRef({ options, values: current, direction, submitRequest, version: 0 });
  // Descendant actions can call the controller during layout effects.
  useInsertionEffect(() => {
    committed.current = {
      options,
      values: current,
      direction,
      submitRequest,
      version: committed.current.version + 1,
    };
  });
  const register = useCallback((id: string, read: () => FormFieldRegistration) => {
    fields.current.set(id, read);
    return () => {
      fields.current.delete(id);
    };
  }, []);
  const refreshLayout = useCallback(() => {
    layoutVersion.current += 1;
  }, []);
  const heading = options.heading;
  const errorMap = new Map(errors.map(({ id, message }) => [id, message]));
  useAnnouncement(errors.length > 0 ? options.errorsLabel : status);

  useLayoutEffect(() => {
    const previous = previousSchema.current;
    const next = options.schema;
    previousSchema.current = next;
    if (!previous && !next) return;
    const { version } = committed.current;
    const unchanged = (name: string) => sameSchemaValidation(previous, next, name);
    const focus = pendingFocus.current;
    if (focus && focus.version < version && !unchanged(focus.field.name)) {
      pendingFocus.current = null;
    }
    setValidation((result) => {
      if (!result || result.version >= version) return result;
      const errors = result.errors.filter(({ id }) => unchanged(id));
      return errors.length === result.errors.length ? result : { ...result, errors };
    });
  }, [options.schema]);
  useLayoutEffect(() => {
    if (pendingFocus.current) focusOverlayField(pendingFocus.current.field.target?.current);
    pendingFocus.current = null;
  });

  async function measureCommittedFields<T>(
    consume: (form: typeof committed.current, rows: FieldRow[]) => T,
    operation: 'read' | 'validate' | 'submit',
  ): Promise<T | undefined> {
    // Descendant layout effects can submit before the containing View attaches.
    if (!root.current) await Promise.resolve();
    for (;;) {
      const container = root.current;
      if (!container) return undefined;
      const form = committed.current;
      const layout = layoutVersion.current;
      const registered = [...fields.current].map(([id, read]) => [id, read()] as const);
      const grid = form.options.fieldGrid;
      const ordered =
        grid && !form.options.schema
          ? registered.sort(([, left], [, right]) =>
              compareFormPosition(
                {
                  slot: left.slot,
                  target: (left.field.layoutTarget ?? left.field.target)?.current,
                },
                {
                  slot: right.slot,
                  target: (right.field.layoutTarget ?? right.field.target)?.current,
                },
              ),
            )
          : registered;
      const entries: FieldRow[] = form.options.schema
        ? schemaFields(
            form.options.schema,
            form.values,
            form.options,
            (name) => fields.current.get(name)?.().field.target,
          ).map((field) => [field.name, field])
        : ordered.map(([id, { field }]) => [id, field]);
      const evaluated: FieldRow[] = entries.map(([id, field]) => {
        const { name, label, disabled, target, layoutTarget } = field;
        const value = operation === 'validate' ? undefined : field.value;
        const error = disabled || operation === 'read' ? undefined : field.validate?.();
        return [id, { name, label, disabled, target, layoutTarget, value, validate: () => error }];
      });
      const positions = await Promise.all(
        grid ? [] : entries.map(([, field]) => measureField(field, container)),
      );
      if (root.current !== container) return undefined;
      if (
        committed.current !== form ||
        (!grid && layoutVersion.current !== layout) ||
        registered.length !== fields.current.size ||
        registered.some(([id, field]) => fields.current.get(id)?.() !== field)
      )
        continue;

      if (grid) return consume(form, evaluated);
      const measured = evaluated.flatMap((entry, index) => {
        const position = positions[index];
        return position ? [{ entry, ...position }] : [];
      });
      const sign = form.direction === 'rtl' ? -1 : 1;
      measured.sort((a, b) => a.y - b.y || sign * (a.x - b.x));
      let index = 0;
      // Preserve the registration slot for any field with no native measurement.
      const rows = evaluated.map((entry, original) =>
        positions[original] ? (measured[index++]?.entry ?? entry) : entry,
      );
      return consume(form, rows);
    }
  }

  function validateFields(form: typeof committed.current, focus: boolean, rows: FieldRow[]) {
    const evaluated = rows.map(([id, field]) => {
      return { id, field, message: field.disabled ? '' : (field.validate?.() ?? '') };
    });
    const result = aggregateFormValidity(evaluated, ({ message }) => message.trim() !== '');
    const { version } = form;
    pendingFocus.current = focus && result.first ? { version, field: result.first.field } : null;
    setValidation({ version, errors: result.errors });
    return result.valid;
  }

  function snapshot(rows: FieldRow[]) {
    return formEntries(rows.map(([, field]) => field));
  }

  async function submit(submitter?: KiNativeFormEntry) {
    const submitRequest = committed.current.submitRequest;
    if (submitRequest) return submitRequest();
    const action = actionVersion.current;
    const submission = ++submitVersion.current;
    await measureCommittedFields((form, rows) => {
      if (action !== actionVersion.current || submission !== submitVersion.current) return;
      const { options } = form;
      setStatus(undefined);
      if (!validateFields(form, true, rows)) return;
      const entries = snapshot(rows);
      const values = submittedValues(submitter ? [...entries, submitter] : entries);
      options.onKiSubmit?.({ values });
      if (options.schema) {
        const byName = new Map(entries);
        options.onKiRespond?.({
          action: 'accept',
          content: readSchemaContent(options.schema, (name) => byName.get(name)),
        });
      }
      setStatus(options.submittedLabel);
    }, 'submit');
  }

  function reset() {
    actionVersion.current += 1;
    const { options } = committed.current;
    pendingFocus.current = null;
    setDraft({ source: options.value, values: options.value ?? {} });
    for (const read of fields.current.values()) read().field.reset?.();
    setValidation(undefined);
    setStatus(undefined);
  }

  function respond(action: 'decline' | 'cancel') {
    actionVersion.current += 1;
    pendingFocus.current = null;
    setValidation(undefined);
    options.onKiRespond?.({ action });
    setStatus(action === 'decline' ? options.declinedLabel : options.cancelledLabel);
  }

  const [controller] = useState(() => ({
    submit: () => {
      void submit();
    },
    reset,
    validate: async (focus = true) => {
      const action = actionVersion.current;
      return (
        (await measureCommittedFields(
          (form, rows) => action === actionVersion.current && validateFields(form, focus, rows),
          'validate',
        )) ?? false
      );
    },
    getFormData: async () =>
      (await measureCommittedFields((_, rows) => snapshot(rows), 'read')) ?? [],
  }));
  useImperativeHandle(options.formRef, () => controller, [controller]);

  function button(key: string, label: string, action: () => void, primary = false) {
    const target = tokens['ki-control-size-touch'];
    return (
      <Pressable
        key={key}
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={disabled ? undefined : action}
        onAccessibilityTap={disabled ? undefined : action}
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

  const body = options.schema ? [] : overlayTextRuns(options.children);
  function authoredRuns(runs: ReturnType<typeof overlayTextRuns>, start: number, grid = false) {
    return runs.map((run, index) => {
      const content = typeof run === 'string' ? <Text>{run}</Text> : run.node;
      return (
        <FormOrder.Provider key={typeof run === 'string' ? index : run.key} value={start + index}>
          {grid ? (
            <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: tokens['ki-form-field-min'] }}>
              {content}
            </View>
          ) : (
            content
          )}
        </FormOrder.Provider>
      );
    });
  }

  return (
    <NativeForm.Provider
      value={{
        controller,
        register,
        refreshLayout,
        errors: errorMap,
        requiredFieldLabel: options.requiredFieldLabel,
        registerSubmitter,
        submitOnEditing: () => {
          const [first] = [...submitters.current.values()]
            .map((read) => read())
            .sort(compareFormPosition);
          return first ? first.activate() : submit();
        },
        submitFrom: submit,
        clearError: (id) => {
          setValidation((result) => {
            if (!result?.errors.some((error) => error.id === id)) return result;
            return { ...result, errors: result.errors.filter((error) => error.id !== id) };
          });
        },
      }}
    >
      <View
        testID={options.testID}
        ref={root}
        collapsable={false}
        onLayout={refreshLayout}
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
            {errors.map(({ id, field, message }) => {
              const label = options.schema
                ? schemaDefinition(options.schema, id)?.title
                : field.label;
              return button(id, `${label ?? field.name}: ${message}`, () => {
                focusOverlayField(fields.current.get(id)?.().field.target?.current);
              });
            })}
          </View>
        )}
        <View
          onLayout={refreshLayout}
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
                  onLayout={refreshLayout}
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
                    submitOnEnter={submitRequest !== undefined || options.showActions}
                    onEdit={(value) => {
                      setDraft({ source: options.value, values: { ...current, [name]: value } });
                      setValidation(
                        (result) =>
                          result && {
                            ...result,
                            errors: result.errors.filter(({ field }) => field.name !== name),
                          },
                      );
                    }}
                  />
                </View>
              ))}
            </Suspense>
          ) : (
            authoredRuns(body, 0, options.fieldGrid)
          )}
        </View>
        {options.showActions && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-form-gap'] }}>
            {options.actions != null ? (
              authoredRuns(overlayTextRuns(options.actions), body.length)
            ) : (
              <>
                {button('submit', options.submitLabel, controller.submit, true)}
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
                  button('reset', options.resetLabel, controller.reset)
                )}
              </>
            )}
          </View>
        )}
      </View>
    </NativeForm.Provider>
  );
}
