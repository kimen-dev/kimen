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
import { hasExecutableSlotUrl } from './slot-url-policy.js';

interface ServerComponentOptions {
  tagName: string;
  propertiesByTag: Record<string, Record<string, string>>;
  hydrateModule: {
    renderToString: typeof renderToString;
    serializeProperty: (value: unknown) => string | number | boolean;
  };
  serializeShadowRoot: 'declarative-shadow-dom';
}

interface ServerRenderContext {
  /** Position inside a disabled fieldset in the surrounding HTML. */
  fieldset?: 'disabled' | 'first-legend';
  /** ID of the authored anchor outside this isolated overlay. */
  anchorId?: string;
  /** Surrounding native form. Include its ID when slots reference it by ID. */
  form?: { id?: string };
  /** Source authored next to an isolated citation. */
  source?: { id: string; title: string; href: string };
}

type ServerProps<Props, ClientOnly extends PropertyKey> = Omit<
  Props,
  Extract<keyof Props, `on${string}`> | 'ref' | 'dangerouslySetInnerHTML' | ClientOnly
> & { ssrContext?: ServerRenderContext };
export type ServerComponent<Props, ClientOnly extends PropertyKey = never> = (
  props: ServerProps<Props, ClientOnly>,
) => Promise<ReactElement>;

const nativeAliases = {
  className: 'class',
  htmlFor: 'for',
  defaultChecked: 'checked',
  defaultValue: 'value',
};
// Numeric CSS properties that React serializes without a length unit.
const unitlessStyles = new Set(
  `
animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth
boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive
flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart
gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight
opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity
stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth
MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp
msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder
msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan
WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup
WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive
WebkitFlexShrink WebkitLineClamp
`
    .trim()
    .split(/\s+/u),
);
const cssName = (name: string) =>
  name.startsWith('--')
    ? name
    : name.replace(/[A-Z]/gu, (letter) => `-${letter.toLowerCase()}`).replace(/^ms-/u, '-ms-');

const svgNamespace = 'http://www.w3.org/2000/svg';
// SVG keeps attributes such as viewBox case-sensitive. Only presentation
// attributes with a hyphenated spelling use the property-to-CSS conversion.
const hyphenatedSvgAttributes = new Set(
  `
accentHeight alignmentBaseline arabicForm baselineShift capHeight clipPath clipRule
colorInterpolation colorInterpolationFilters colorProfile colorRendering dominantBaseline
enableBackground fillOpacity fillRule floodColor floodOpacity fontFamily fontSize fontSizeAdjust
fontStretch fontStyle fontVariant fontWeight glyphName glyphOrientationHorizontal
glyphOrientationVertical horizAdvX horizOriginX imageRendering letterSpacing lightingColor
markerEnd markerMid markerStart maskType overlinePosition overlineThickness paintOrder
pointerEvents renderingIntent shapeRendering stopColor stopOpacity strikethroughPosition
strikethroughThickness strokeDasharray strokeDashoffset strokeLinecap strokeLinejoin
strokeMiterlimit strokeOpacity strokeWidth textAnchor textDecoration textRendering transformOrigin
underlinePosition underlineThickness unicodeBidi unicodeRange unitsPerEm vAlphabetic vHanging
vIdeographic vMathematical vectorEffect vertAdvY vertOriginX vertOriginY wordSpacing writingMode xHeight
`
    .trim()
    .split(/\s+/u),
);
const qualifiedSvgAttributes = {
  xlinkActuate: 'xlink:actuate',
  xlinkArcrole: 'xlink:arcrole',
  xlinkHref: 'xlink:href',
  xlinkRole: 'xlink:role',
  xlinkShow: 'xlink:show',
  xlinkTitle: 'xlink:title',
  xlinkType: 'xlink:type',
  xmlBase: 'xml:base',
  xmlLang: 'xml:lang',
  xmlSpace: 'xml:space',
  xmlnsXlink: 'xmlns:xlink',
};

function slotAttributeName(node: HTMLElement | SVGElement, name: string) {
  if (Object.hasOwn(nativeAliases, name)) return nativeAliases[name as keyof typeof nativeAliases];
  if (node.namespaceURI !== svgNamespace) return name;
  if (Object.hasOwn(qualifiedSvgAttributes, name))
    return qualifiedSvgAttributes[name as keyof typeof qualifiedSvgAttributes];
  return hyphenatedSvgAttributes.has(name) ? cssName(name) : name;
}

// Enumerated boolean attributes have distinct true and false string values.
const booleanStrings = new Set([
  'autoreverse',
  'contenteditable',
  'draggable',
  'externalresourcesrequired',
  'focusable',
  'preservealpha',
  'spellcheck',
]);

const hostBooleanAttributes = new Set(['autofocus', 'hidden', 'inert', 'itemscope']);

function setAttribute(node: HTMLElement | SVGElement, name: string, value: unknown) {
  if (value == null || name === 'ref' || name === 'key') return;
  if (name.startsWith('on') || name === 'dangerouslySetInnerHTML') {
    throw new TypeError('Server-rendered slots accept static markup');
  }
  if (name === 'style' && typeof value === 'object') {
    for (const [property, declaration] of Object.entries(value)) {
      if (typeof declaration === 'string')
        node.style.setProperty(cssName(property), declaration.trim());
      else if (typeof declaration === 'number') {
        const unit =
          declaration === 0 || property.startsWith('--') || unitlessStyles.has(property)
            ? ''
            : 'px';
        node.style.setProperty(cssName(property), String(declaration) + unit);
      }
    }
    return;
  }
  const attribute = slotAttributeName(node, name);
  if (node.localName === 'iframe' && attribute.toLowerCase() === 'srcdoc') return;
  if (
    node.localName === 'meta' &&
    /^http-?equiv$/iu.test(attribute) &&
    typeof value === 'string' &&
    /^refresh$/iu.test(value.trim())
  )
    return;
  if (node.localName === 'template' && attribute.toLowerCase() === 'shadowrootmode') {
    throw new TypeError('Server-rendered slots cannot declare shadow roots');
  }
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
    attribute.startsWith('data-') ||
    booleanStrings.has(attribute.toLowerCase())
  ) {
    const text = String(value);
    if (!hasExecutableSlotUrl(node.localName, attribute, text)) node.setAttribute(attribute, text);
  } else if (value) {
    node.setAttribute(attribute, '');
  }
}

// The RSC renderer owns the surrounding tree. Stencil receives the authored
// intrinsic slot elements before its first render and serializes them with DSD.
function appendSlots(
  host: HTMLElement | SVGElement | DocumentFragment,
  children: ReactNode,
  applyAttribute: typeof setAttribute,
  selected?: ReadonlySet<string>,
) {
  Children.forEach(children, (child) => {
    if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') {
      host.appendChild(host.ownerDocument.createTextNode(String(child)));
    } else if (isValidElement<Record<string, unknown>>(child)) {
      const { children: content, ...props } = child.props;
      if (child.type === Fragment) {
        appendSlots(host, content as ReactNode, applyAttribute, selected);
        return;
      }
      if (typeof child.type !== 'string') {
        throw new TypeError('Server-rendered slots accept text, fragments and intrinsic elements');
      }
      const tag = child.type;
      const svg =
        tag === 'svg' ||
        ('namespaceURI' in host &&
          host.namespaceURI === svgNamespace &&
          host.localName !== 'foreignObject');
      const node = svg
        ? host.ownerDocument.createElementNS(svgNamespace, tag)
        : host.ownerDocument.createElement(tag);
      const initialValue = props['value'] ?? props['defaultValue'];
      if (tag === 'textarea' || tag === 'select' || tag === 'input') {
        delete props['value'];
        delete props['defaultValue'];
      }
      if (tag === 'input') {
        props['checked'] = props['checked'] ?? props['defaultChecked'];
        delete props['defaultChecked'];
        props['value'] = initialValue;
      }
      if (tag === 'option' && selected) delete props['selected'];
      for (const [name, value] of Object.entries(props)) applyAttribute(node, name, value);
      if (tag === 'textarea') {
        const text = initialValue ?? content;
        if (text != null) {
          if (
            typeof text !== 'string' &&
            typeof text !== 'number' &&
            typeof text !== 'bigint' &&
            typeof text !== 'boolean'
          ) {
            throw new TypeError('Server-rendered textarea slots accept plain text');
          }
          const value = String(text);
          // HTML consumes the first LF immediately after the opening tag.
          node.textContent = value.startsWith('\n') ? '\n' + value : value;
        }
      } else {
        const options =
          tag === 'select' && initialValue != null
            ? new Set((Array.isArray(initialValue) ? initialValue : [initialValue]).map(String))
            : selected;
        const container = tag === 'template' && !svg ? (node as HTMLTemplateElement).content : node;
        appendSlots(container, content as ReactNode, applyAttribute, options);
      }
      if (tag === 'option') {
        const explicitValue = node.getAttribute('value');
        const value =
          explicitValue ?? node.textContent.replace(/[\t\n\f\r ]+/gu, ' ').replace(/^ | $/gu, '');
        // The hydrate serializer normalizes edge whitespace in text nodes.
        if (explicitValue === null && value !== value.trim()) node.setAttribute('value', value);
        if (selected?.has(value)) node.setAttribute('selected', '');
      }
      host.appendChild(node);
    }
  });
}

function reactStyle(cssText: string): Map<string, string> {
  const values = new Map<string, string>();
  let start = 0;
  let quote = '';
  let nested = 0;
  for (let index = 0; index < cssText.length; index += 1) {
    const char = cssText[index];
    if (char === '\\') {
      index += 1;
    } else if (quote) {
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if ('([{'.includes(char ?? '')) {
      nested += 1;
    } else if (')]}'.includes(char ?? '')) {
      nested -= 1;
    } else if (char === ';' && nested === 0) {
      const rule = cssText.slice(start, index);
      start = index + 1;
      const colon = rule.indexOf(':');
      if (colon < 0) continue;
      const property = rule.slice(0, colon).trim();
      const name = property.startsWith('--')
        ? property
        : property
            .replace(/-([a-z])/gu, (_, letter: string) => letter.toUpperCase())
            .replace(/^Ms/u, 'ms');
      values.set(name, rule.slice(colon + 1).trim());
    }
  }
  return values;
}

function attachRenderContext(host: HTMLElement, context: ServerRenderContext) {
  const document = host.ownerDocument;
  const form = context.form ? document.createElement('form') : undefined;
  const fieldset = context.fieldset ? document.createElement('fieldset') : undefined;
  const sources = context.source ? document.createElement('ki-sources') : undefined;
  const anchor = context.anchorId ? document.createElement('button') : undefined;
  if (form) {
    if (context.form?.id) form.id = context.form.id;
    document.body.appendChild(form);
    form.appendChild(host);
  }
  if (fieldset) {
    fieldset.setAttribute('disabled', '');
    (form ?? document.body).appendChild(fieldset);
    const parent =
      context.fieldset === 'first-legend'
        ? fieldset.appendChild(document.createElement('legend'))
        : fieldset;
    parent.appendChild(host);
  }
  if (anchor && context.anchorId) {
    anchor.id = context.anchorId;
    anchor.setAttribute('type', 'button');
    document.body.appendChild(anchor);
  }
  if (sources && context.source) {
    const source = document.createElement('ki-source');
    source.setAttribute('source-id', context.source.id);
    source.setAttribute('title', context.source.title);
    source.setAttribute('href', context.source.href);
    sources.appendChild(source);
    document.body.appendChild(sources);
  }
  return () => {
    if (form || fieldset) document.body.appendChild(host);
    (form ?? fieldset)?.remove();
    sources?.remove();
    anchor?.remove();
  };
}

/** Generates a server component over the existing wrapper props and Stencil attribute metadata. */
export function createServerComponent<
  Props extends object,
  ClientOnly extends PropertyKey = never,
>({
  tagName,
  propertiesByTag,
  hydrateModule,
  serializeShadowRoot,
}: ServerComponentOptions): ServerComponent<Props, ClientOnly> {
  const applyAttribute: typeof setAttribute = (node, name, value) => {
    const properties =
      node.namespaceURI !== svgNamespace && Object.hasOwn(propertiesByTag, node.localName)
        ? propertiesByTag[node.localName]
        : undefined;
    if (value != null && properties) {
      const attribute = Object.hasOwn(properties, name)
        ? properties[name]
        : Object.values(properties).find((attribute) => attribute === name);
      if (attribute !== undefined) {
        const text = String(hydrateModule.serializeProperty(value));
        if (!hasExecutableSlotUrl(node.localName, attribute, text))
          node.setAttribute(attribute, text);
        return;
      }
    }
    setAttribute(node, name, value);
  };
  return async ({ ssrContext, ...props }) => {
    const attributes: Record<string, string | boolean> = {};
    const authoredStyle = (props as { style?: CSSProperties }).style;
    let initialStyle: Map<string, string> | undefined;
    let style: CSSProperties | undefined = authoredStyle;
    let detachContext: (() => void) | undefined;
    let clientHtml = '';
    const { html } = await hydrateModule.renderToString(`<${tagName}></${tagName}>`, {
      fullDocument: false,
      serializeShadowRoot,
      removeUnusedStyles: false,
      beforeHydrate(document: Document) {
        const host = document.querySelector<HTMLElement>(tagName);
        if (!host) throw new Error(`SSR render returned no ${tagName} host`);
        for (const [name, value] of Object.entries(props)) {
          if (name === 'children') appendSlots(host, value as ReactNode, applyAttribute);
          else applyAttribute(host, name, value);
        }
        clientHtml = host.innerHTML;
        if (authoredStyle) initialStyle = reactStyle(host.style.cssText);
        if (ssrContext) detachContext = attachRenderContext(host, ssrContext);
      },
      afterHydrate(document: Document) {
        const host = document.querySelector<HTMLElement>(tagName);
        if (!host) throw new Error(`SSR render returned no ${tagName} host`);
        for (const { name, value } of Array.from(host.attributes)) {
          // React reserves ref for its host callback. The citation resolver
          // also reads this serialized reference before and after registration.
          const attribute =
            tagName === 'ki-citation' && name === 'ref' ? 'data-ki-citation-ref' : name;
          // React's custom-element mount uses the native properties when
          // they exist. A serialized empty string is false for those props.
          const presence =
            hostBooleanAttributes.has(attribute) &&
            (attribute !== 'hidden' || value.toLowerCase() !== 'until-found');
          attributes[attribute] = presence ? true : value;
        }
        if (host.style.cssText) {
          const declarations = reactStyle(host.style.cssText);
          const stencilStyle = Object.fromEntries(
            [...declarations].filter(([name, value]) => initialStyle?.get(name) !== value),
          );
          style = { ...authoredStyle, ...stencilStyle };
        }
        delete attributes['style'];
        detachContext?.();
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
      clientHtml,
    });
  };
}
