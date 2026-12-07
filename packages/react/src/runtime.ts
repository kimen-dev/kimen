import {
  createElement,
  forwardRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  version,
} from 'react';
import type {
  EventHandler,
  SyntheticEvent,
  FunctionComponent,
  HTMLAttributes,
  RefAttributes,
} from 'react';

export type EventName<T extends Event = Event> = string & { __eventType: T };
type EventNames = Record<string, string>;
interface Registration extends EventListenerObject {
  callback: EventListener;
}

interface PropResets {
  defaults: Readonly<Record<string, unknown>>;
  attributes: Readonly<Record<string, string | null>>;
}
// eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/consistent-type-definitions -- preserve the generated default event type
type NoEvents = {};
type StencilProps<I extends HTMLElement, E extends EventNames, C, R extends keyof C> = Omit<
  HTMLAttributes<I>,
  keyof E
> &
  Partial<{
    // Match the generated event type, including the fallback for an untyped name.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- preserve the wrapper's existing event signature
    [K in keyof E]: E[K] extends EventName<infer T> ? (event: T) => void : (event: any) => void;
  }> &
  Required<Pick<C, R>> & { [K in Exclude<keyof C, R>]?: C[K] | undefined } & RefAttributes<I>;

export type StencilReactComponent<
  I extends HTMLElement,
  E extends EventNames = NoEvents,
  C = Omit<I, keyof HTMLElement>,
  R extends keyof C = never,
> = FunctionComponent<StencilProps<I, E, C, R>>;

const useCommitEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const reactOnly = new Set(['children', 'localName', 'style']);
const legacyFormCommitTags = new Set([
  'ki-code-input',
  'ki-color-picker',
  'ki-combobox',
  'ki-date-picker',
  'ki-file-upload',
]);
const classTokens = (value: string): string[] => value.match(/\S+/gu) ?? [];
const selectFormValueKey = Symbol.for('kimen.select.form-value.v1');
const selectValueSequence = Symbol.for('kimen.select.value-sequence.v1');
const controlReleaseKey = Symbol.for('kimen.control-release.v1');
const dialogOpenSequence = Symbol.for('kimen.dialog.open-sequence.v1');

type ControlRelease = (sequence?: number, request?: number) => void;
type ReleaseEntry = ControlRelease | { value: unknown; sequence?: number; request?: number };
type ControlHost = HTMLElement & {
  [selectValueSequence]?: number;
  [dialogOpenSequence]?: number;
  [controlReleaseKey]?: Map<string, ReleaseEntry>;
};

function releaseDialogOpen(host: ControlHost, request: number): void {
  const sequence = (host[dialogOpenSequence] = (host[dialogOpenSequence] ?? 0) + 1);
  const handlers = host[controlReleaseKey] ?? new Map<string, ReleaseEntry>();
  host[controlReleaseKey] = handlers;
  const release = handlers.get('open');
  if (typeof release === 'function') release(sequence, request);
  else handlers.set('open', { value: Reflect.get(host, 'open'), sequence, request });
}

function advanceSelectValue(host: ControlHost): number {
  const sequence = (host[selectValueSequence] ?? 0) + 1;
  host[selectValueSequence] = sequence;
  return sequence;
}

function trackSelectValueBeforeDefinition(host: ControlHost): boolean {
  if (host.ownerDocument.defaultView?.customElements.get('ki-select')) return false;
  const own = Object.getOwnPropertyDescriptor(host, 'value');
  if (!own?.set) {
    // Until upgrade, a plain own property cannot distinguish equal writes.
    // The custom element consumes this temporary descriptor during upgrade.
    let pending: unknown = own?.value;
    Object.defineProperty(host, 'value', {
      configurable: true,
      enumerable: true,
      get: () => pending,
      set: (value: unknown) => {
        advanceSelectValue(host);
        pending = value;
      },
    });
  }
  return true;
}

// React 18 does not synthesize onChange on a custom element. The listener
// below preserves the FormEvent shape of the wrapper's existing React prop.
function callLegacyFormChange(listener: EventListener, event: Event, host: HTMLElement): void {
  let stopped = false;
  const change: SyntheticEvent<HTMLElement> = {
    nativeEvent: event,
    currentTarget: host,
    target: event.target ?? host,
    bubbles: event.bubbles,
    cancelable: event.cancelable,
    get defaultPrevented() {
      return event.defaultPrevented;
    },
    eventPhase: event.eventPhase,
    isTrusted: event.isTrusted,
    timeStamp: event.timeStamp,
    type: event.type,
    preventDefault: () => {
      event.preventDefault();
    },
    isDefaultPrevented: () => event.defaultPrevented,
    stopPropagation() {
      stopped = true;
      event.stopPropagation();
    },
    isPropagationStopped: () => stopped,
    persist: () => undefined,
  };
  (listener as unknown as EventHandler<SyntheticEvent<HTMLElement>>)(change);
}

export function createComponent<
  I extends HTMLElement,
  E extends EventNames = NoEvents,
  C = Omit<I, keyof HTMLElement>,
  R extends keyof C = never,
>({
  tagName,
  elementClass,
  events,
  mutableProps = [],
  propResetData = '{"defaults":{},"attributes":{}}',
  defineCustomElement,
  initialAttributes = {},
}: {
  tagName: string;
  elementClass: { prototype: I };
  events: E;
  mutableProps?: readonly string[];
  propResetData?: string;
  defineCustomElement: () => void;
  initialAttributes?: Readonly<Record<string, string>>;
}): StencilReactComponent<I, E, C, R> {
  defineCustomElement();
  const presentation = Object.entries(initialAttributes);
  const eventNames: EventNames = events;
  const legacyFormCommit = version.startsWith('18.') && legacyFormCommitTags.has(tagName);
  const eventName = (key: string) =>
    Object.hasOwn(events, key)
      ? eventNames[key]
      : legacyFormCommit && key === 'onChange'
        ? 'change'
        : undefined;
  let resets: PropResets | undefined;

  const Component = forwardRef<I, StencilProps<I, E, C, R>>((props, ref) => {
    const host = useRef<I | null>(null);
    const previous = useRef<Record<string, unknown>>({});
    const listeners = useRef(new Map<string, Registration>());
    const previousClass = useRef('');
    const openRequest = useRef<number | undefined>(undefined);
    const { className, class: legacyClass, ...rest } = props as Record<string, unknown>;
    const desired = classTokens((className ?? legacyClass ?? '') as string);
    const nextClass = desired.join(' ');
    // Keep React's initial host values stable across renders. After the
    // first render the wrapper owns class tokens and Stencil reflects props.
    const initialHostProps = useRef<Record<string, string | undefined> | null>(null);
    if (initialHostProps.current === null) {
      initialHostProps.current = { class: nextClass || undefined };
      for (const [key, attribute] of presentation) {
        const value = rest[key];
        if (typeof value === 'string') initialHostProps.current[attribute] = value;
      }
    }
    const reactProps: Record<string, unknown> = {};
    const elementProps: Record<string, unknown> = {};
    for (const key of Object.keys(rest)) {
      const useProperty =
        !reactOnly.has(key) && (key in elementClass.prototype || eventName(key) !== undefined);
      (useProperty ? elementProps : reactProps)[key] = rest[key];
    }

    useCommitEffect(() => {
      // Child commits have already updated the live controls. Reconcile against
      // those values without scheduling writes beyond this layout effect.
      const node = host.current;
      if (!node) return;
      const properties = node as unknown as Record<PropertyKey, unknown>;
      const releaseHost: ControlHost = node;
      const old = previous.current;
      const keys = new Set([...Object.keys(elementProps), ...Object.keys(old)]);
      const deferDialogOpen = tagName === 'ki-dialog' && keys.delete('open');
      // Property setters can dispatch synchronously during this commit.
      for (const key of keys) {
        const event = eventName(key);
        if (!event) continue;
        const value = elementProps[key];
        const listener = listeners.current.get(event);
        if (typeof value === 'function') {
          // Keep the wrapper's registration separate from native listeners
          // that might use the same callback, and preserve listener order.
          if (listener) listener.callback = value as EventListener;
          else {
            const registration: Registration = {
              callback: value as EventListener,
              handleEvent(event) {
                if (legacyFormCommit && event.type === 'change') {
                  if (event.target === node) callLegacyFormChange(this.callback, event, node);
                } else if (tagName !== 'ki-dialog' || event.target === node) {
                  this.callback(event);
                }
              },
            };
            listeners.current.set(event, registration);
            node.addEventListener(event, registration);
          }
        } else if (listener) {
          node.removeEventListener(event, listener);
          listeners.current.delete(event);
        }
      }
      for (const key of keys) {
        if (eventName(key)) continue;
        const value = elementProps[key];
        const selectValue = tagName === 'ki-select' && key === 'value';
        const beforeDefinition = selectValue && trackSelectValueBeforeDefinition(releaseHost);
        const controlled = mutableProps.includes(key);
        if (value === undefined) {
          if (old[key] === undefined) continue;
          if (controlled) {
            const handlers = releaseHost[controlReleaseKey] ?? new Map<string, ReleaseEntry>();
            releaseHost[controlReleaseKey] = handlers;
            const release = handlers.get(key);
            // The temporary setter stamps the release and clears its
            // pending value. A subsequent bare write gets a newer number.
            if (beforeDefinition) properties[key] = undefined;
            const sequence = selectValue
              ? beforeDefinition
                ? releaseHost[selectValueSequence]
                : advanceSelectValue(releaseHost)
              : undefined;
            if (typeof release === 'function') release(sequence);
            else
              handlers.set(key, {
                value: properties[key],
                ...(sequence === undefined ? {} : { sequence }),
              });
            continue;
          }
          const presentationAttribute = Object.hasOwn(initialAttributes, key)
            ? initialAttributes[key]
            : undefined;
          if (presentationAttribute !== undefined) {
            // These props also describe the initial HTML. Releasing one
            // restores omission so the element supplies its presentation.
            properties[key] = undefined;
            node.removeAttribute(presentationAttribute);
            continue;
          }
          resets ??= JSON.parse(propResetData) as PropResets;
          if (Object.hasOwn(resets.defaults, key)) {
            const fallback = resets.defaults[key];
            properties[key] = Array.isArray(fallback) ? Array.from<unknown>(fallback) : fallback;
          } else {
            const builtIn = key in HTMLElement.prototype;
            const attribute = Object.hasOwn(resets.attributes, key)
              ? resets.attributes[key]
              : builtIn && !key.startsWith('aria')
                ? key
                : key.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);
            if (attribute != null) node.removeAttribute(attribute);
            if (!builtIn && properties[key] !== undefined) properties[key] = undefined;
          }
          continue;
        }
        if (controlled) {
          const handlers = releaseHost[controlReleaseKey];
          if (typeof handlers?.get(key) === 'object') handlers.delete(key);
          // Select reads its live roster, including before slotchange. Its
          // public value projects both omission and an empty option as ''.
          // Before the Select reader is installed, a property may still
          // contain the projection from before a queued reset.
          const current = properties[selectValue ? selectFormValueKey : key];
          if (Object.is(value, current)) continue;
        } else if (Object.is(value, old[key])) continue;
        properties[key] = value;
        if (value === null) {
          const attribute = Object.hasOwn(initialAttributes, key)
            ? initialAttributes[key]
            : undefined;
          if (attribute !== undefined || key in HTMLElement.prototype)
            node.removeAttribute(attribute ?? key);
        }
      }
      // Stencil also owns classes on the host, including hydration and scope markers.
      if (previousClass.current !== nextClass) {
        for (const token of classTokens(previousClass.current)) {
          if (!desired.includes(token)) node.classList.remove(token);
        }
        node.classList.add(...desired);
        previousClass.current = nextClass;
      }
      // Opening can focus content and synchronously announce the decision.
      if (deferDialogOpen) {
        const dialog: ControlHost = node;
        if (elementProps['open'] === undefined && openRequest.current !== undefined) {
          releaseDialogOpen(dialog, openRequest.current);
          openRequest.current = undefined;
        } else if (
          elementProps['open'] !== undefined &&
          !Object.is(properties['open'], elementProps['open'])
        ) {
          openRequest.current = (dialog[dialogOpenSequence] ?? 0) + 1;
          properties['open'] = elementProps['open'];
        }
      }
      previous.current = elementProps;
    });

    useCommitEffect(() => {
      const node = host.current;
      if (!node) return;
      const registrations = listeners.current;
      node.removeAttribute('defer-hydration');
      return () => {
        for (const [event, listener] of registrations) node.removeEventListener(event, listener);
        registrations.clear();
      };
    }, []);

    const attach = useCallback(
      (node: I | null) => {
        host.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );
    return createElement(tagName, {
      suppressHydrationWarning: true,
      ...reactProps,
      ...initialHostProps.current,
      ref: attach,
    });
  });
  Component.displayName = tagName;
  return Component as unknown as StencilReactComponent<I, E, C, R>;
}
