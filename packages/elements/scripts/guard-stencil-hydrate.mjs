import { isStencilHydrateRuntime } from './stencil-client-runtime.mjs';

export const guardStencilHydrate = {
  name: 'kimen-guard-stencil-hydrate',
  transform(code, id) {
    if (!isStencilHydrateRuntime(id)) return null;
    // Keep diagnostics scoped to Stencil's current render window. A process
    // listener would swallow unrelated failures in concurrent requests.
    // When hydrating an authored property, custom deserializers and accessors
    // need the initialized component instance rather than its prototype or host.
    const patches = [
      // An unfinished :host() match could repartition a run of non-parenthesis
      // characters exponentially. Each loop now consumes one character or
      // one balanced group, with no overlapping alternatives.
      [String.raw`(?:\\([^)(]*\\)|[^)(]*)+?`, String.raw`(?:\\([^)(]*\\)|[^)(])*?`],
      [
        '  cssText = insertPolyfillHostInCssText(cssText);',
        `  cssText = insertPolyfillHostInCssText(translateProjectedSlots(cssText, scopeId2));`,
      ],
      ['selector.split(",").map((shallowPart)', 'splitScopedSelectors(selector).map((shallowPart)'],
      ['rule.selector.split(",").map((sel)', 'splitScopedSelectors(rule.selector).map((sel)'],
      ['const parts = m[2].split(",");', 'const parts = splitScopedSelectors(m[2]);'],
      [
        'if (char === "}" || char === ",") {',
        'if (char === "}" || char === "{" || char === ",") {',
      ],
      [
        'const orgSelector = (prefixSelector + slottedSelector).trim();',
        String.raw`prefixSelector = prefixSelector.replace(/\/\*[\s\S]*?\*\//g, "");
      const orgSelector = (prefixSelector + slottedSelector).trim();`,
      ],
      [
        'var computeMode = (elm) =>',
        String.raw`var splitScopedSelectors = (selector) => {
          const selectors = [];
          let depth = 0;
          let start = 0;
          for (const token of selector.matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[()[\],]/g)) {
            if (token[0] === "(" || token[0] === "[") depth++;
            if (token[0] === ")" || token[0] === "]") depth--;
            if (token[0] === "," && depth === 0) {
              selectors.push(selector.slice(start, token.index));
              start = token.index + 1;
            }
          }
          selectors.push(selector.slice(start));
          return selectors;
        };
        var projectedSlotAttribute = "data-ki-ssr-slots";
        var projectedSlotKey = (scope, name) => scope + ":" + encodeURIComponent(name);
        // Keep the slot's scope and name on the actual relocated elements.
        // A parent can own several slots, including the default projection.
        var recordProjectedSlot = (element, scope, name) => {
          const keys = new Set((element.getAttribute(projectedSlotAttribute) || "").split(/\s+/).filter(Boolean));
          keys.add(scope);
          keys.add(projectedSlotKey(scope, name));
          element.setAttribute(projectedSlotAttribute, Array.from(keys).join(" "));
        };
        var translateProjectedSlots = (style, scope) => style.replace(
          /(slot(?:\[name(?:=(?:"[^"]*"|'[^']*'|[\w-]+))?\]|:not\(\[name\]\)|:is\((?:\[name=(?:"[^"]*"|'[^']*'|[\w-]+)\]\s*,?\s*)+\))?)?::slotted\(((?:[^()]|\([^()]*\))+)\)/g,
          (_, qualifier, subject) => {
            const names = Array.from((qualifier || "").matchAll(/\[name=(?:"([^"]*)"|'([^']*)'|([\w-]+))\]/g),
              (match) => match[1] ?? match[2] ?? match[3]);
            if (qualifier === "slot:not([name])") names.push("");
            const keys = names.length ? names.map((name) => projectedSlotKey(scope, name)) : [scope];
            const marker = keys.map((key) => "[" + projectedSlotAttribute + '~="' + key + '"]').join(",");
            return "::slotted(" + subject + (qualifier === "slot[name]" ? "[slot]" : "") + ":where(" + marker + "))";
          },
        );
        var computeMode = (elm) =>`,
      ],
      [
        '          const parentNodeRef = slotRefNode.parentNode;',
        `          const parentNodeRef = slotRefNode.parentNode;
          if (cmpMeta.$flags$ & 128 && !hostElm.shadowRoot && nodeToRelocate.nodeType === 1) {
            recordProjectedSlot(nodeToRelocate, scopeId, slotRefNode["s-sn"]);
          }`,
      ],
      ['    connectedElements.clear();', ''],
      [
        '        if (opts.clientHydrateAnnotations) {',
        `        // Scope ownership comes from the rendered tree, independently of
        // the annotations that clientHydrateAnnotations/staticComponents omit.
        const rendered = win2.document.__kimenRenderedElements = new Map();
        const scopes = win2.document.__kimenScopedElements = new Map();
        for (const host of connectedElements) {
          const ref = getHostRef(host);
          if (!ref || !host.isConnected) continue;
          const elements = [];
          const visit = (vnode) => {
            if (vnode.$elm$) elements.push(vnode.$elm$);
            for (const child of vnode.$children$ || []) if (child) visit(child);
          };
          for (const child of ref.$vnode$?.$children$ || []) if (child) visit(child);
          rendered.set(host, elements);
          if (!host.shadowRoot && ref.$cmpMeta$.$flags$ & 128) scopes.set(host, elements);
        }
        connectedElements.clear();
        if (opts.clientHydrateAnnotations) {`,
      ],
      [
        'var computeMode = (elm) =>',
        `// The registered stylesheet map belongs to the current document.
        // Cache translations of the compiled, immutable styles across renders.
        var scopedStyles = new Map();
        var scopedStyleFor = (style, scopeId, applyScope) => {
          const key = (applyScope ? 'scope:' : 'parts:') + scopeId;
          if (!scopedStyles.has(key)) {
            scopedStyles.set(key, applyScope ? scopeCss(style, scopeId, true) : expandPartSelectors(style));
          }
          return scopedStyles.get(key);
        };
        var computeMode = (elm) =>`,
      ],
      [
        'style = scopeCss(style, scopeId2, true);',
        'style = scopedStyleFor(style, scopeId2, true);',
      ],
      ['style = expandPartSelectors(style);', 'style = scopedStyleFor(style, scopeId2, false);'],
      [
        'var computeMode = (elm) =>',
        `var inheritsDisabledFieldset = (element) => {
          for (let child = element, parent; (parent = child.parentElement); child = parent) {
            if (parent.localName !== 'fieldset' || !parent.hasAttribute('disabled')) continue;
            const firstLegend = Array.from(parent.children).find((sibling) => sibling.localName === 'legend');
            if (child !== firstLegend) return true;
          }
          return false;
        };
        var computeMode = (elm) =>`,
      ],
      [
        'endNewInstance();',
        `endNewInstance();
        // Server DOM has no formDisabledCallback. Initialize the same FACE
        // state before connection, without invoking browser validity APIs.
        if (cmpMeta.$flags$ & 64 && inheritsDisabledFieldset(elm)) {
          const instance = hostRef.$lazyInstance$;
          if ('formDisabled' in instance) instance.formDisabled = true;
        }`,
      ],
      [
        'var scheduleUpdate = (hostRef, isInitialLoad) => {',
        `var failHydrateUpdate = (hostRef, error) => {
          const elm = hostRef.$hostElement$;
          consoleError(error, elm);
          hostRef.$onRenderResolve$?.();
          hostRef.$onRenderResolve$ = void 0;
          hostRef.$onReadyResolve$?.(elm);
        };
        var scheduleUpdate = (hostRef, isInitialLoad) => {`,
      ],
      [
        'const dispatch = () => dispatchHooks(hostRef, isInitialLoad);',
        `const dispatch = async () => {
          try {
            await dispatchHooks(hostRef, isInitialLoad);
          } catch (error) {
            failHydrateUpdate(hostRef, error);
          }
        };`,
      ],
      [
        'Promise.all(childrenPromises).then(postUpdate).catch(postUpdate);',
        'Promise.all(childrenPromises).then(postUpdate).catch((error) => failHydrateUpdate(hostRef, error));',
      ],
      [
        'return instance[method](arg);',
        `const result = instance[method](arg);
        return isPromisey(result) ? Promise.resolve(result).catch((error) => consoleError(error, elm)) : result;`,
      ],
      [
        'try {\n          new Cstr(hostRef);\n        } catch (e) {\n          consoleError(e, elm);\n        }',
        'new Cstr(hostRef);',
      ],
      [
        `        if (attrValue != null) {
          if ((_a2 = cmpMeta.$deserializers$) == null ? void 0 : _a2[memberName]) {
            for (const deserializer of cmpMeta.$deserializers$[memberName]) {
              const [[methodName]] = Object.entries(deserializer);
              attrPropVal = cstr.prototype[methodName](attrValue, memberName);
            }
          } else {
            attrPropVal = parsePropertyValue(attrValue, memberFlags, !!(cmpMeta.$flags$ & 64 /* formAssociated */));
          }
        }
        if (propValue !== void 0) {
          attrPropVal = propValue;
          delete elm[memberName];
        }
        if (attrPropVal !== void 0) {
          if (origSetter) {
            origSetter.apply(elm, [attrPropVal]);
            attrPropVal = origGetter ? origGetter.apply(elm) : attrPropVal;
          }
          (_b = hostRef == null ? void 0 : hostRef.$instanceValues$) == null ? void 0 : _b.set(memberName, attrPropVal);
        }`,
        `        const deserializers = attrValue != null && cmpMeta.$deserializers$?.[memberName];
        if (attrValue != null && !deserializers) {
          attrPropVal = parsePropertyValue(attrValue, memberFlags, !!(cmpMeta.$flags$ & 64 /* formAssociated */));
        }
        if (propValue !== void 0) {
          attrPropVal = propValue;
          delete elm[memberName];
        }
        if (attrPropVal !== void 0 && !origSetter) {
          hostRef?.$instanceValues$.set(memberName, attrPropVal);
        }`,
      ],
      [
        `        hostRef.$fetchedCbList$.push(() => {
          var _a3;
          if (!((_a3 = hostRef == null ? void 0 : hostRef.$instanceValues$) == null ? void 0 : _a3.has(memberName))) {`,
        `        hostRef.$fetchedCbList$.push(() => {
          const instance = hostRef.$lazyInstance$;
          if (deserializers && propValue === void 0) {
            for (const deserializer of deserializers) {
              const [[methodName]] = Object.entries(deserializer);
              attrPropVal = instance[methodName](attrValue, memberName);
            }
          }
          if (origSetter && attrPropVal !== void 0) {
            origSetter.call(instance, attrPropVal);
            attrPropVal = origGetter ? origGetter.call(instance) : attrPropVal;
          }
          if (((deserializers || origSetter) && attrPropVal !== void 0) || !hostRef.$instanceValues$.has(memberName)) {`,
      ],
    ];
    for (const [source, replacement] of patches) {
      if (code.split(source).length !== 2) {
        throw new Error(
          `Stencil changed the hydration error boundary near ${source.split('\n')[0]}`,
        );
      }
      code = code.replaceAll(source, () => replacement);
    }
    return { code, map: null };
  },
};
