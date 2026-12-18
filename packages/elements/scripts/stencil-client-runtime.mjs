import { deferredAction } from './ssr-native-actions.mjs';

// The module the Stencil compiler resolves `@stencil/core/internal/client`
// to, with or without the query its lazy build appends: the client runtime
// each Kimen build bundles, which the elements build's Rollup plugins
// rewrite or name.
const CLIENT_RUNTIME = /[\\/]@stencil[\\/]core[\\/]internal[\\/]client[\\/]index\.js(?:\?.*)?$/u;

/** Whether a Rollup module id is Stencil's client runtime. */
export const isStencilClientRuntime = (id) => CLIENT_RUNTIME.test(id);

const HYDRATE_RUNTIME = /[\\/]@stencil[\\/]core[\\/]internal[\\/]hydrate[\\/]index\.js(?:\?.*)?$/u;

/** Whether a Rollup module id is Stencil's server component runtime. */
export const isStencilHydrateRuntime = (id) => HYDRATE_RUNTIME.test(id);

// Stencil imports HTMLElement into each direct component module under its
// native name. Keep that binding native, including for instanceof checks in
// component code. The first instance field runs before any authored fields
// can overwrite a property set on an element awaiting definition.
const directClass = /\bclass(?: \w+)? extends HTMLElement \{/gu;
const registerCall = 'this.__registerHost();';

export const preserveStencilPreDefinitionProps = {
  name: 'kimen-preserve-stencil-pre-definition-props',
  transform(code, id) {
    if (!isStencilClientRuntime(id)) {
      if (!code.includes(registerCall)) return null;
      if (code.match(directClass)?.length !== 1) {
        throw new Error('Review Stencil direct component fields before publishing upgrade support');
      }
      return {
        code: code.replace(directClass, '$& #kimenPreUpgrade = this.__capturePreUpgradeProps();'),
        map: null,
      };
    }

    const proxy = 'var proxyCustomElement = (Cstr, compactMeta) => {';
    const register = `      __registerHost() {
        registerHost(this, cmpMeta);
      },`;
    if ([proxy, register].some((anchor) => code.split(anchor).length !== 2)) {
      throw new Error(
        'Review Stencil direct component registration before publishing upgrade support',
      );
    }

    return {
      code: code.replace(proxy, `var preUpgradeProps;\n${proxy}`).replace(
        register,
        `      __capturePreUpgradeProps() {
        let props;
        for (const name of Object.getOwnPropertyNames(this)) {
          if (!(cmpMeta.$members$?.[name]?.[0] & 31 /* Prop */)) continue;
          const descriptor = Object.getOwnPropertyDescriptor(this, name);
          if ("value" in descriptor) (props ??= []).push([name, descriptor]);
        }
        if (props) (preUpgradeProps ??= new WeakMap()).set(this, props);
      },
      __registerHost() {
        const props = preUpgradeProps?.get(this);
        if (props) {
          preUpgradeProps.delete(this);
          for (const [name, descriptor] of props) Object.defineProperty(this, name, descriptor);
        }
        registerHost(this, cmpMeta);
      },`,
      ),
      map: null,
    };
  },
};

// Stencil registers instances in the constructor body and adopts their own
// fields into its state map. A downstream compiler can lower fields to
// assignments, which hit the inherited proxy setter before registration.
export const preserveStencilFieldInitializers = {
  name: 'kimen-preserve-stencil-field-initializers',
  transform(code, id) {
    if (!isStencilClientRuntime(id) && !isStencilHydrateRuntime(id)) return null;
    const earlyAssignment = `          set(newValue) {
            const ref = getHostRef(this);
            if (!ref) {
              return;
            }`;
    if (code.split(earlyAssignment).length !== 2) {
      throw new Error('Review Stencil proxy setters before publishing class field support');
    }
    return {
      code: code.replaceAll(
        earlyAssignment,
        `          set(newValue) {
            const ref = getHostRef(this);
            if (!ref) {
              Object.defineProperty(this, memberName, {
                value: newValue, configurable: true, enumerable: true, writable: true,
              });
              return;
            }`,
      ),
      map: null,
    };
  },
};

// Stencil 4's hydration walk indexes arrays the renderer already owns.
// Iterating those same entries directly removes bookkeeping from the
// hydration-only client path and keeps the visit order, including holes.
export const compactStencilHydration = {
  name: 'kimen-compact-stencil-hydration',
  transform(code, id) {
    if (!isStencilClientRuntime(id)) return null;
    const patches = [
      [
        /^ {2}const shadowRoot = hostElm\.shadowRoot;$/gmu,
        `const shadowRoot = hostElm.shadowRoot;
        const focusRoot = hostElm.getRootNode();
        const focused = focusRoot.activeElement;
        const keepFocus = focused && hostElm.contains(focused);`,
      ],
      [
        /let crIndex = 0;\s+const crLength = childRenderNodes\.length;\s+let childRenderNode;\s+for \(crIndex; crIndex < crLength; crIndex\+\+\) \{\s+childRenderNode = childRenderNodes\[crIndex\];/gu,
        'for (const childRenderNode of childRenderNodes) {',
      ],
      [
        /const snLen = slottedNodes\.length;[\s\S]*?^ {2}if \(BUILD14\.scoped && scopeId2 && slotNodes\.length\) \{$/gmu,
        `let currentPos = 0;
        for (const group of slottedNodes) {
          if (!group) continue;
          for (let index = 0; index < group.length; index++) {
            const [slot, node, owner] = group[index];
            const host = hosts[owner] ??= plt.$orgLocNodes$.get(owner);
            if (!host) continue;
            if (host.shadowRoot && node.parentElement !== host) {
              host.insertBefore(node, group[index - 1]?.[1].nextSibling);
            }
            const shadow = host.shadowRoot;
            if (!shadow || !shadowRoot) {
              if (!slot["s-cr"]) {
                slot["s-cr"] = shadow && !host["s-cr"] ? host : (host.__childNodes || host.childNodes)[0];
              }
              addSlotRelocateNode(node, slot, false, node["s-oo"] || currentPos);
              if (node.parentElement?.shadowRoot && node.getAttribute?.("slot")) node.removeAttribute("slot");
              if (BUILD14.experimentalSlotFixes) patchSlottedNode(node);
            }
            currentPos = (node["s-oo"] || currentPos) + 1;
          }
        }
        if (BUILD14.scoped && scopeId2 && slotNodes.length) {`,
      ],
      [
        /slottedNodes\[slotNodeId\]\.push\(\{ slot: slotNode, node: slottedNode, hostId \}\);/gu,
        'slottedNodes[slotNodeId].push([slotNode, slottedNode, hostId]);',
      ],
      [
        /let rnIdex = 0;\s+const rnLen = shadowRootNodes\.length;\s+if \(rnLen\) \{\s+for \(rnIdex; rnIdex < rnLen; rnIdex\+\+\) \{\s+const node = shadowRootNodes\[rnIdex\];/gu,
        'if (shadowRootNodes.length) { for (const node of shadowRootNodes) {',
      ],
      [
        /^ {8}childVNode = createSimpleVNode\(\{[\s\S]*?^ {8}\}\);$/gmu,
        // Scoped HTML namespaces generated IDs while the nodes share the
        // document. Restore their local references as Stencil adopts them
        // into a shadow root, including attributes absent from its VNode.
        `if (shadowRootNodes) for (const attr of node.attributes) {
          const prefix = hostId + "_";
          if (attr.value.includes(prefix)) attr.value = attr.value.replaceAll(prefix, "");
        }
        childVNode = createSimpleVNode(childIdSplt, 0, node);`,
      ],
      [
        /^ {6}childVNode = createSimpleVNode\(\{[\s\S]*?^ {6}\}\);$/gmu,
        'childVNode = createSimpleVNode(childIdSplt, 1, node);',
      ],
      [
        /^var createSimpleVNode = \(vnode\) => \{[\s\S]*?^\};$/gmu,
        // Element annotations start with the host ID. Comments add a type
        // prefix and use zero when their child index is absent.
        `var createSimpleVNode = (parts, offset, node) => {
          const attrs = offset ? null : { class: node.className || "" };
          if (attrs && node.hasAttribute("${deferredAction}")) {
            node.removeAttribute("${deferredAction}");
            // Give the first client diff ownership of the temporary attributes.
            if (node.localName === "button") attrs.disabled = true;
            else {
              attrs["aria-disabled"] = "true";
              attrs.tabindex = "-1";
            }
          }
          const vnode = newVNode(offset ? null : node.tagName.toLowerCase(), null);
          vnode.$hostId$ = parts[offset];
          vnode.$nodeId$ = parts[offset + 1];
          vnode.$depth$ = parts[offset + 2];
          vnode.$index$ = offset ? parts[4] || "0" : parts[3];
          vnode.$elm$ = node;
          vnode.$attrs$ = attrs;
          return vnode;
        };`,
      ],
      [
        /^ {4}if \(node\.shadowRoot\) \{\n {6}for \(i2 = node\.shadowRoot\.childNodes\.length[^\n]*\n[\s\S]*?^ {4}\}\n {2}\} else if \(node\.nodeType === 8 \/\* CommentNode \*\/\) \{$/gmu,
        `for (const root of [node.shadowRoot, node]) {
          if (!root) continue;
          const children = root.__childNodes || root.childNodes;
          for (let index = children.length; index--;) {
            clientHydrate(parentVNode, childRenderNodes, slotNodes, shadowRootNodes, hostElm,
              children[index], hostId, slottedNodes);
          }
        }
      } else if (node.nodeType === 8) {`,
      ],
      [
        /^ {4}let i2 = 0;\n {4}if \(node\.shadowRoot\) \{[\s\S]*?^ {4}\}\n {2}\} else if \(node\.nodeType === 8 \/\* CommentNode \*\/\) \{$/gmu,
        `for (const root of [node.shadowRoot, node]) {
          if (root) for (const child of root.__childNodes || root.childNodes) {
            initializeDocumentHydrate(child, orgLocNodes);
          }
        }
      } else if (node.nodeType === 8) {`,
      ],
      [
        /\(\(\(_a = childRenderNode\.\$tag\$\) == null \? void 0 : _a\.toString\(\)\.includes\("-"\)\) && childRenderNode\.\$tag\$ !== "slot-fb" && !childRenderNode\.\$elm\$\.shadowRoot\)/gu,
        '(childRenderNode.$tag$?.includes("-") && childRenderNode.$tag$ !== "slot-fb" && !node.shadowRoot)',
      ],
      [
        /BUILD25\.hydrateClientSide && ancestorComponent\.nodeType === 1 \/\* ElementNode \*\/ && ancestorComponent\.hasAttribute\("s-id"\) && ancestorComponent\["s-p"\] \|\| ancestorComponent\["s-p"\]/gu,
        'ancestorComponent["s-p"]',
      ],
      [
        /^ {2}endHydrate\(\);$/gmu,
        // Moving an adopted slot child can blur its focused field even though
        // the input and its selection survive. Respect any new focus target.
        `if (keepFocus && focused.isConnected &&
            (!focusRoot.activeElement || focusRoot.activeElement === hostElm.ownerDocument.body)) {
          focused.focus({ preventScroll: true });
        }
        endHydrate();`,
      ],
    ];
    for (const [pattern, replacement] of patches) {
      if (code.match(pattern)?.length !== 1) {
        throw new Error('Stencil changed the hydration walk; review the paired client build');
      }
      code = code.replace(pattern, replacement);
    }
    return { code, map: null };
  },
};

// Stencil's platform constants can cross chunk boundaries. Fold the guarded
// branch before splitting chunks so client components keep their old code.
export const foldStencilPlatformGuard = {
  name: 'kimen-fold-stencil-platform-guard',
  transform(code) {
    if (!code.includes('Build.isBrowser')) return null;
    const platform =
      /\bimport\s*\{[^}]*\bBuild\b[^}]*\}\s*from\s*["']@stencil\/core\/internal\/(client|hydrate)["']/u.exec(
        code,
      )?.[1];
    if (!platform) return null;
    return {
      code: code.replaceAll(/\bBuild\.isBrowser\b/gu, platform === 'client' ? 'true' : 'false'),
      map: null,
    };
  },
};
