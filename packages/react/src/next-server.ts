import type { renderToString } from '@kimen/elements/hydrate';
import {
  Children,
  type CSSProperties,
  Fragment,
  createElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';

import { HydratedHost } from './next-client.js';

interface ServerComponentOptions {
  tagName: string;
  properties: Record<string, string>;
  hydrateModule: () => Promise<{
    renderToString: typeof renderToString;
    serializeProperty: (value: unknown) => string | number | boolean;
  }>;
  serializeShadowRoot: 'declarative-shadow-dom';
}

type ServerProps<Props> = Omit<
  Props,
  Extract<keyof Props, `on${string}`> | 'ref' | 'dangerouslySetInnerHTML'
>;
const nativeAliases = {
  className: 'class',
  htmlFor: 'for',
  defaultChecked: 'checked',
  defaultValue: 'value',
};
const cssName = (name: string) =>
  name.startsWith('--')
    ? name
    : name.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`).replace(/^ms-/u, '-ms-');

function setAttribute(node: HTMLElement, name: string, value: unknown) {
  if (value == null || name === 'ref' || name === 'key') return;
  if (name.startsWith('on') || name === 'dangerouslySetInnerHTML') {
    throw new TypeError('Server-rendered slots accept static markup');
  }
  if (name === 'style' && typeof value === 'object') {
    for (const [property, declaration] of Object.entries(value)) {
      if (typeof declaration === 'string') node.style.setProperty(cssName(property), declaration);
      else if (typeof declaration === 'number') {
        // React applies its CSS number rules to the original host style.
        node.style.setProperty(cssName(property), String(declaration));
      }
    }
    return;
  }
  const attribute = Object.hasOwn(nativeAliases, name)
    ? nativeAliases[name as keyof typeof nativeAliases]
    : name;
  if (
    typeof value !== 'string' &&
    typeof value !== 'number' &&
    typeof value !== 'bigint' &&
    typeof value !== 'boolean'
  ) {
    throw new TypeError(`Unsupported value for attribute ${attribute}`);
  }
  if (!/^[a-z_][\w:.-]*$/iu.test(attribute)) throw new TypeError(`Invalid attribute ${attribute}`);
  if (
    typeof value !== 'boolean' ||
    attribute.startsWith('aria-') ||
    attribute.startsWith('data-')
  ) {
    node.setAttribute(attribute, String(value));
  } else if (value) {
    node.setAttribute(attribute, '');
  }
}

// The RSC renderer owns the surrounding tree. Stencil receives the authored
// intrinsic slot elements before its first render and serializes them with DSD.
function appendSlots(host: HTMLElement, children: ReactNode) {
  Children.forEach(children, (child) => {
    if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') {
      host.appendChild(host.ownerDocument.createTextNode(String(child)));
    } else if (isValidElement<Record<string, unknown>>(child)) {
      const { children: content, ...props } = child.props;
      if (child.type === Fragment) {
        appendSlots(host, content as ReactNode);
        return;
      }
      if (typeof child.type !== 'string') {
        throw new TypeError('Server-rendered slots accept text, fragments and intrinsic elements');
      }
      const node = host.ownerDocument.createElement(child.type);
      for (const [name, value] of Object.entries(props)) setAttribute(node, name, value);
      appendSlots(node, content as ReactNode);
      host.appendChild(node);
    }
  });
}

function reactStyle(style: string): CSSProperties {
  return Object.fromEntries(
    [...style.matchAll(/([\w-]+):\s*([^;]+);/gu)].map(([, name = '', value]) => [
      name.startsWith('--')
        ? name
        : name
            .replace(/-([a-z])/gu, (_, letter: string) => letter.toUpperCase())
            .replace(/^Ms/u, 'ms'),
      value,
    ]),
  );
}

/** Generates a server component over the existing wrapper props and Stencil attribute metadata. */
export function createServerComponent<Props extends object>({
  tagName,
  properties,
  hydrateModule,
  serializeShadowRoot,
}: ServerComponentOptions): (props: ServerProps<Props>) => Promise<ReactElement> {
  return async (props) => {
    const hydrate = await hydrateModule();
    const attributes: Record<string, string> = {};
    let style: CSSProperties | undefined;
    const { html } = await hydrate.renderToString(`<${tagName}></${tagName}>`, {
      fullDocument: false,
      serializeShadowRoot,
      removeUnusedStyles: false,
      beforeHydrate(document: Document) {
        const host = document.querySelector<HTMLElement>(tagName);
        if (!host) throw new Error(`SSR render returned no ${tagName} host`);
        for (const [name, value] of Object.entries(props)) {
          if (name === 'children') appendSlots(host, value as ReactNode);
          else if (value != null && Object.hasOwn(properties, name)) {
            const attribute = properties[name];
            if (attribute !== undefined)
              host.setAttribute(attribute, String(hydrate.serializeProperty(value)));
          } else setAttribute(host, name, value);
        }
      },
      afterHydrate(document: Document) {
        const host = document.querySelector<HTMLElement>(tagName);
        if (!host) throw new Error(`SSR render returned no ${tagName} host`);
        for (const { name, value } of Array.from(host.attributes)) attributes[name] = value;
        if (host.style.cssText) style = reactStyle(host.style.cssText);
        delete attributes['style'];
      },
    });
    const openingTag = /^\s*<[^\s>]+(?:\s+[^\s=>]+(?:="[^"]*")?)*>/u.exec(html)?.[0];
    const end = html.lastIndexOf(`</${tagName}>`);
    if (!openingTag || end < openingTag.length) {
      throw new Error(`SSR render returned incomplete ${tagName} markup`);
    }
    return createElement(HydratedHost, {
      tagName,
      attributes,
      style,
      html: html.slice(openingTag.length, end),
    });
  };
}
