import {
  readWizardEntries,
  uniqueWizardSteps,
  wizardActiveIndex,
  wizardStepState,
} from '#kimen-shared/ki-wizard-state';
import {
  isValidElement,
  lazy,
  Suspense,
  useCallback,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentType } from 'react';
import { Text, View } from 'react-native';

import { announceNative } from './activity.js';
import { submittedValues } from './form-controller.js';
import type { KiNativeFormValues } from './form-controller.js';
import { resolveKiWizardProps } from './generated/ki-wizard.js';
import type { KiWizardProps } from './generated/ki-wizard.js';
import { CompositeAction } from './composite-action.js';
import { useLocalizer } from './locale-text.js';
import { overlayTextRuns } from './overlay-text.js';
import { formInk } from './form-contrast.js';
import { useOverlayValue } from './overlay-value.js';
import { separatorBoundary } from './separator-paint.js';
import { useComponentTheme } from './theme-context.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { WizardPosition } from './wizard-owner.js';
import type { WizardRegistration } from './wizard-owner.js';

export type {
  KiFormField,
  KiFormSchema,
  KiWizardItem,
  KiWizardProps,
  Scalar,
} from './generated/ki-wizard.js';

interface Transition {
  readonly step: WizardRegistration;
  readonly invalid: boolean;
}

const AuthoredStep = lazy(async () => ({
  default: (await import('./ki-wizard-step.js')).KiWizardStep,
}));

const WizardProgress = lazy(async () => ({
  default: (await import('./wizard-progress.js')).WizardProgress,
}));

export function KiWizard(props: KiWizardProps) {
  const options = resolveKiWizardProps(props);
  const localized = useLocalizer('ki-wizard');
  const currentLabel = localized('currentLabel', options.currentLabel);
  const errorLabel = localized('errorLabel', options.errorLabel);
  const { direction, tokens, typography } = useComponentTheme('ki-wizard', 'ki-card');
  const [current, setCurrent] = useOverlayValue(options.current, options.current !== undefined);
  const [steps, setSteps] = useState<ReadonlyMap<string, WizardRegistration>>(() => new Map());
  const [completed, setCompleted] = useState<ReadonlySet<string>>(() => new Set());
  const [invalid, setInvalid] = useState<string>();
  const [transition, setTransition] = useState<Transition>();
  const [finish, setFinish] = useState<{ values: KiNativeFormValues }>();
  const busy = useRef(false);
  const register = useCallback((step: WizardRegistration) => {
    setSteps((previous) => new Map(previous).set(step.identity, step));
    return () => {
      setSteps((previous) => {
        if (previous.get(step.identity) !== step) return previous;
        const remaining = new Map(previous);
        remaining.delete(step.identity);
        return remaining;
      });
    };
  }, []);
  const roster = uniqueWizardSteps(
    [...steps.values()].sort((first, second) => first.order - second.order),
    ({ identity }, ids) => {
      let id = identity;
      while (ids.has(id)) id += '-';
      return id;
    },
  );
  const index = wizardActiveIndex(roster, current);
  const active = roster[index];
  const definitions =
    options.steps &&
    uniqueWizardSteps(options.steps, (_step, ids) => {
      let index = 1;
      while (ids.has(`step-${String(index)}`)) index++;
      return `step-${String(index)}`;
    });
  const visibleSteps = active ? roster : (definitions ?? []);
  const visibleIndex = active ? index : wizardActiveIndex(visibleSteps, current);
  const preview = active ? undefined : definitions?.[visibleIndex];
  const count = localized('countLabel', options.countLabel)
    .replaceAll('{current}', String(visibleIndex + 1))
    .replaceAll('{total}', String(visibleSteps.length));
  const status = options.statusLabel ? `${count} · ${options.statusLabel}` : count;
  const stateLabel = {
    current: currentLabel,
    done: localized('doneLabel', options.doneLabel),
    error: errorLabel,
    upcoming: localized('upcomingLabel', options.upcomingLabel),
  };
  const paint = tokens['ki-card-bg'];

  const committed = useRef({ active, roster, index, options });
  useInsertionEffect(() => {
    committed.current = { active, roster, index, options };
  });
  const lastActive = useRef<string | undefined>(undefined);
  const requested = useRef(options.current);
  useLayoutEffect(() => {
    const changed = requested.current !== options.current;
    requested.current = options.current;
    const previous = lastActive.current;
    lastActive.current = active?.identity;

    if (transition) {
      setTransition(undefined);
      if (active?.identity !== transition.step.identity) return;
      void active.controller.focusStep(transition.invalid);
      announceNative(
        `${active.label}, ${transition.invalid ? errorLabel : currentLabel}, ${count}`,
      );
      options.onKiStepChange?.({ current: active.id });
    } else if (changed && previous && active && previous !== active.identity) {
      void active.controller.focusStep();
      announceNative(`${active.label}, ${currentLabel}, ${count}`);
    }
  }, [
    active,
    count,
    options.current,
    currentLabel,
    errorLabel,
    options.onKiStepChange,
    transition,
  ]);

  useLayoutEffect(() => {
    if (!finish) return;
    setFinish(undefined);
    options.onKiFinish?.(finish);
  }, [finish, options.onKiFinish]);

  const move = useCallback(
    (step: WizardRegistration, firstInvalid = false) => {
      setCurrent(step.id);
      setTransition({ step, invalid: firstInvalid });
    },
    [setCurrent],
  );

  function goBack() {
    const { roster, index } = committed.current;
    const previous = roster[index - 1];
    if (previous && !busy.current) move(previous);
  }

  const goForward = useCallback(
    async (identity?: string) => {
      const { active, roster, index, options } = committed.current;
      if (!active || busy.current || (identity !== undefined && active.identity !== identity))
        return;
      busy.current = true;
      const next = roster[index + 1];
      const currentWork = () => {
        const current = committed.current;
        return (
          current.active?.identity === active.identity &&
          current.roster.length === roster.length &&
          current.roster.every((step, position) => {
            const previous = roster[position];
            return step.controller === previous?.controller && step.id === previous.id;
          })
        );
      };
      try {
        if (next) {
          const valid = !options.linear || (await active.controller.validate());
          if (!currentWork()) return;
          if (!valid) {
            setInvalid(active.id);
            void active.controller.focusStep(true);
            return;
          }
          setInvalid(undefined);
          setCompleted((previous) => new Set(previous).add(active.id));
          move(next);
          return;
        }

        const result = await readWizardEntries(roster, (step) =>
          currentWork() ? step.controller : undefined,
        );
        if (!result || !currentWork()) return;
        if ('invalid' in result) {
          setInvalid(result.invalid);
          const first = roster.find(({ id }) => id === result.invalid);
          if (first === active) void active.controller.focusStep(true);
          else if (first) move(first, true);
          return;
        }
        setInvalid(undefined);
        setFinish({ values: submittedValues(result.entries) });
      } finally {
        busy.current = false;
      }
    },
    [move],
  );

  function footerAction(label: string, activate: () => void, primary: boolean, disabled = false) {
    const fill =
      tokens[
        disabled
          ? 'ki-surface-disabled-base-em'
          : primary
            ? 'ki-surface-primary-high-em'
            : 'ki-surface-s0'
      ];
    const pressedFill = tokens[primary ? 'ki-surface-primary-med-em' : 'ki-surface-s2'];
    const ink = disabled
      ? tokens['ki-text-base-em']
      : formInk(
          tokens,
          tokens[primary ? 'ki-text-primary-on-primary' : 'ki-text-high-em'],
          [fill, pressedFill],
          4.5,
        );
    return (
      <CompositeAction
        label={label}
        disabled={disabled}
        onActivate={activate}
        paint={{ fill, ink, pressedFill }}
        style={{
          flexShrink: 1,
          borderWidth: tokens['ki-control-border-width'],
          borderColor:
            tokens[
              disabled
                ? 'ki-outline-low-em'
                : primary
                  ? 'ki-surface-primary-high-em'
                  : 'ki-outline-control'
            ],
        }}
      >
        {(color) => <Text style={{ ...typography['body-1'], color, flexShrink: 1 }}>{label}</Text>}
      </CompositeAction>
    );
  }

  const authored = definitions
    ? definitions.map(({ id, label, description, schema }) => ({
        key: id,
        node: (
          <Suspense
            fallback={
              preview?.id === id && (
                <View>
                  <Text
                    accessibilityRole="header"
                    style={{
                      ...typography['title-2'],
                      fontWeight: tokens['ki-typography-weight-body-semibold'],
                      color: tokens['ki-text-high-em'],
                    }}
                  >
                    {label}
                  </Text>
                  {!!description && (
                    <Text style={{ ...typography['body-1'], color: tokens['ki-text-med-em'] }}>
                      {description}
                    </Text>
                  )}
                </View>
              )
            }
          >
            <AuthoredStep
              stepId={id}
              label={label}
              description={description}
              schema={schema}
              chooseLabel={localized('chooseLabel', options.chooseLabel)}
              integerLabel={localized('integerLabel', options.integerLabel)}
              maxLengthLabel={localized('maxLengthLabel', options.maxLengthLabel)}
              minLengthLabel={localized('minLengthLabel', options.minLengthLabel)}
            />
          </Suspense>
        ),
      }))
    : overlayTextRuns(options.children).flatMap((run) =>
        typeof run !== 'string' &&
        isValidElement(run.node) &&
        typeof run.node.type === 'function' &&
        canonicalGenUiViews.get(run.node.type as ComponentType<never>) === 'ki-wizard-step'
          ? [run]
          : [],
      );

  return (
    <View
      testID={options.testID}
      style={{
        direction,
        backgroundColor: paint,
        borderRadius: tokens['ki-card-radius'],
        borderColor: tokens['ki-card-border-color'],
        borderWidth: tokens['ki-card-border-width'],
        padding: tokens['ki-card-body-padding'],
        gap: tokens['ki-wizard-gap'],
      }}
    >
      {(active ?? preview) && (
        <Suspense
          fallback={
            <Text
              accessibilityRole="progressbar"
              accessibilityLabel={localized('label', options.label)}
              accessibilityValue={{
                min: 0,
                max: visibleSteps.length,
                now: visibleIndex + 1,
                text: count,
              }}
              style={{ ...typography['body-1'], color: tokens['ki-text-high-em'] }}
            >
              {count}
            </Text>
          }
        >
          <WizardProgress
            label={localized('label', options.label)}
            currentLabel={stateLabel.current}
            doneLabel={stateLabel.done}
            errorLabel={stateLabel.error}
            upcomingLabel={stateLabel.upcoming}
            summaryLabel={localized('countLabel', options.countLabel)}
            steps={visibleSteps.map((step, position) => ({
              key: 'identity' in step ? step.identity : step.id,
              label: step.label,
              state: wizardStepState(step.id, position === visibleIndex, invalid, completed),
              error: position === visibleIndex && invalid === step.id ? errorLabel : undefined,
            }))}
          />
        </Suspense>
      )}
      {authored.map(({ key, node }, order) => (
        <WizardPosition.Provider
          key={key}
          value={{ order, register, submit: goForward, selection: active?.identity }}
        >
          {node}
        </WizardPosition.Provider>
      ))}
      {(active ?? preview) && (
        <View style={{ gap: tokens['ki-layout-spacing-md'] }}>
          <View
            style={separatorBoundary(
              tokens['ki-outline-hairline-width'],
              formInk(tokens, tokens['ki-wizard-footer-border'], paint),
            )}
          />
          {options.statusLabel && (
            <Text style={{ ...typography['body-1'], color: tokens['ki-text-med-em'] }}>
              {status}
            </Text>
          )}
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tokens['ki-layout-spacing-md'] }}
          >
            {footerAction(
              localized('backLabel', options.backLabel),
              goBack,
              false,
              !active || index === 0,
            )}
            {footerAction(
              visibleIndex === visibleSteps.length - 1
                ? localized('finishLabel', options.finishLabel)
                : localized('nextLabel', options.nextLabel),
              () => {
                void goForward();
              },
              true,
              !active,
            )}
          </View>
        </View>
      )}
    </View>
  );
}
