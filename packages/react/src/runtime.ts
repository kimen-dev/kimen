import { createElement, forwardRef, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { FunctionComponent, HTMLAttributes, RefAttributes } from 'react';

export type EventName<T extends Event = Event> = string & { __eventType: T };
type EventNames = Record<string, string>;
interface Registration extends EventListenerObject {
  callback: EventListener;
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
}: {
  tagName: string;
  elementClass: { prototype: I };
  events: E;
  defineCustomElement: () => void;
  initialAttributes?: Readonly<Record<string, string>>;
}): StencilReactComponent<I, E, C, R> {
  defineCustomElement();
  const presentation = Object.entries(initialAttributes);
  const eventNames: EventNames = events;
  const eventName = (key: string) => (Object.hasOwn(events, key) ? eventNames[key] : undefined);

  const Component = forwardRef<I, StencilProps<I, E, C, R>>((props, ref) => {
    const host = useRef<I | null>(null);
    const previous = useRef<Record<string, unknown>>({});
    const listeners = useRef(new Map<string, Registration>());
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

    useCommitEffect(() => {
      const node = host.current;
      if (!node) return;
      const properties = node as unknown as Record<string, unknown>;
      const old = previous.current;
      const keys = new Set([...Object.keys(elementProps), ...Object.keys(old)]);
      const commitDialogOpen = tagName === 'ki-dialog' && keys.delete('open');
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
                if (tagName !== 'ki-dialog' || event.target === node) this.callback(event);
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
        properties[key] = value;
        if (value == null) {
          const attribute = Object.hasOwn(initialAttributes, key)
            ? initialAttributes[key]
            : undefined;
          if (attribute !== undefined || key in HTMLElement.prototype) {
            node.removeAttribute(attribute ?? key);
          }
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
      if (commitDialogOpen) properties['open'] = elementProps['open'];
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
