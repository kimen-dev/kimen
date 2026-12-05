import { createElement, forwardRef, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { FunctionComponent, HTMLAttributes, RefAttributes } from 'react';

export type EventName<T extends Event = Event> = string & { __eventType: T };
type EventNames = Record<string, string>;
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
  Required<Pick<C, R>> &
  Partial<Omit<C, R>> &
  RefAttributes<I>;

export type StencilReactComponent<
  I extends HTMLElement,
  E extends EventNames = NoEvents,
  C = Omit<I, keyof HTMLElement>,
  R extends keyof C = never,
> = FunctionComponent<StencilProps<I, E, C, R>>;

const useCommitEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const reactOnly = new Set(['children', 'localName', 'style']);
const classTokens = (value: string): string[] => value.match(/\S+/gu) ?? [];
const selectFormValueKey = Symbol.for('kimen.select.form-value.v1');
const controlReleaseKey = Symbol.for('kimen.control-release.v1');
const selectValueSequence = Symbol.for('kimen.select.value-sequence.v1');
type Release = ((sequence?: number) => void) | { value: unknown; sequence?: number };

type ControlHost = HTMLElement & {
  [controlReleaseKey]?: Map<string, Release>;
  [selectValueSequence]?: number;
};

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

export function createComponent<
  I extends HTMLElement,
  E extends EventNames = NoEvents,
  C = Omit<I, keyof HTMLElement>,
  R extends keyof C = never,
>({
  tagName,
  elementClass,
  events,
  defineCustomElement,
  initialAttributes = {},
  mutableProps = [],
  propAttributes = {},
  propDefaults,
}: {
  tagName: string;
  elementClass: { prototype: I };
  events: E;
  defineCustomElement: () => void;
  initialAttributes?: Readonly<Record<string, string>>;
  mutableProps?: readonly string[];
  propAttributes?: Readonly<Record<string, string | null>>;
  propDefaults?: () => Readonly<Record<string, unknown>>;
}): StencilReactComponent<I, E, C, R> {
  defineCustomElement();
  const presentation = Object.entries(initialAttributes);
  const eventNames: EventNames = events;
  const eventName = (key: string) => (Object.hasOwn(events, key) ? eventNames[key] : undefined);

  const Component = forwardRef<I, StencilProps<I, E, C, R>>((props, ref) => {
    const host = useRef<I | null>(null);
    const previous = useRef<Record<string, unknown>>({});
    const listeners = useRef(new Map<string, EventListenerObject>());
    const previousClass = useRef('');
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

    // Child layout effects have applied any wrapper properties on the new
    // options by the time the Select wrapper compares its live value.
    useCommitEffect(() => {
      const node = host.current;
      if (!node) return;
      const properties = node as unknown as Record<PropertyKey, unknown>;
      const releaseHost: ControlHost = node;
      const old = previous.current;
      for (const key of new Set([...Object.keys(elementProps), ...Object.keys(old)])) {
        const value = elementProps[key];
        const selectValue = tagName === 'ki-select' && key === 'value';
        const beforeDefinition = selectValue && trackSelectValueBeforeDefinition(releaseHost);
        const event = eventName(key);
        if (event) {
          const listener = listeners.current.get(event);
          if (typeof value === 'function') {
            // Keep the wrapper's registration separate from native listeners
            // that might use the same callback, and preserve listener order.
            if (listener) listener.handleEvent = value as EventListener;
            else {
              const registration = { handleEvent: value as EventListener };
              listeners.current.set(event, registration);
              node.addEventListener(event, registration);
            }
          } else if (listener) {
            node.removeEventListener(event, listener);
            listeners.current.delete(event);
          }
        } else {
          const controlled = mutableProps.includes(key);
          if (value === undefined) {
            if (old[key] === undefined) continue;
            if (controlled) {
              const handlers = releaseHost[controlReleaseKey] ?? new Map<string, Release>();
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
            const builtIn = key in HTMLElement.prototype;
            const attribute = Object.hasOwn(propAttributes, key)
              ? propAttributes[key]
              : builtIn && !key.startsWith('aria')
                ? key
                : key.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`);
            if (attribute != null) node.removeAttribute(attribute);
            const initial = propDefaults?.()[key];
            if (!builtIn || initial !== undefined) properties[key] = initial;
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
          if (value === null && key in HTMLElement.prototype) node.removeAttribute(key);
        }
      }
      previous.current = elementProps;

      // Stencil also owns classes on the host, including hydration and scope markers.
      if (previousClass.current !== nextClass) {
        for (const token of classTokens(previousClass.current)) {
          if (!desired.includes(token)) node.classList.remove(token);
        }
        node.classList.add(...desired);
        previousClass.current = nextClass;
      }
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
