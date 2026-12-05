import { hasToggleActivation } from './prepare.js';
import { acceptsEnumValue, acceptsNumberOrString, ownEntry } from './validate.js';
import type { CatalogEntry, CatalogPropConstraint } from './validate.js';

type Scalar = boolean | number | string;
interface ActionSignal {
  readonly type: string;
  readonly detail?: unknown;
}

/**
 * The live-state props a declared-event activation reports (FR-003, S17): the
 * control's own value channel, which the user changes in place. A renderer-
 * wide policy, applied only where the entry declares
 * the prop and only when the live value has the declared type, so nothing
 * undeclared or mistyped ever crosses the action channel.
 */
const LIVE_STATE_PROPS = ['checked', 'selected', 'value', 'collapsed'] as const;

export function matchesConstraint(
  value: unknown,
  constraint: CatalogPropConstraint,
): value is boolean | number | string {
  switch (constraint.type) {
    case 'boolean':
      return typeof value === 'boolean';
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'number-or-string':
      return acceptsNumberOrString(value);
    case 'enum':
      return acceptsEnumValue(value, constraint);
    default:
      return typeof value === 'string';
  }
}

export function liveActionData(
  props: Readonly<Record<string, Scalar>>,
  entry: CatalogEntry | undefined,
  event: ActionSignal,
  read: (name: string, constraint: CatalogPropConstraint) => Scalar | undefined,
  hasValue: boolean,
): Record<string, boolean | number | string> {
  const data: Record<string, boolean | number | string> = { ...props };
  // An explicit activation can carry a requested number before the host
  // commits it. Read only own data fields for declared numeric props.
  if (entry?.activationEvent === event.type && 'detail' in event) {
    const detail = event.detail;
    if (typeof detail === 'object' && detail !== null) {
      for (const [name, constraint] of Object.entries(entry.props)) {
        if (constraint.type !== 'number') continue;
        const value: unknown = Object.getOwnPropertyDescriptor(detail, name)?.value;
        if (
          typeof value === 'number' &&
          Number.isSafeInteger(value) &&
          value >= (constraint.minimum ?? -Infinity) &&
          value <= (constraint.maximum ?? Infinity)
        ) {
          data[name] = value;
        }
      }
    }
  }
  const stateProps = hasToggleActivation(entry) ? ['selected'] : LIVE_STATE_PROPS;
  for (const name of stateProps) {
    const constraint = ownEntry(entry?.props, name);
    if (constraint === undefined) {
      continue;
    }
    const live = read(name, constraint);
    if (live !== undefined) {
      data[name] = live;
    } else if (name === 'value' && constraint.required !== true && hasValue) {
      // A cleared optional value should not resurrect the initial spec prop.
      delete data['value'];
    }
  }
  return data;
}
