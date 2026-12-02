// Generated from the component inventory by scripts/write-loader.mjs.
const modules = {
  "ki-explainer": () => import("./register/ki-explainer.js"),
  "ki-scene-agent-loop": () => import("./register/ki-scene-agent-loop.js"),
  "ki-scene-agents": () => import("./register/ki-scene-agents.js"),
  "ki-scene-aggregate": () => import("./register/ki-scene-aggregate.js"),
  "ki-scene-analogy": () => import("./register/ki-scene-analogy.js"),
  "ki-scene-anatomy": () => import("./register/ki-scene-anatomy.js"),
  "ki-scene-before-after": () => import("./register/ki-scene-before-after.js"),
  "ki-scene-big-number": () => import("./register/ki-scene-big-number.js"),
  "ki-scene-call-stack": () => import("./register/ki-scene-call-stack.js"),
  "ki-scene-causal-chain": () => import("./register/ki-scene-causal-chain.js"),
  "ki-scene-checklist": () => import("./register/ki-scene-checklist.js"),
  "ki-scene-code-morph": () => import("./register/ki-scene-code-morph.js"),
  "ki-scene-custom": () => import("./register/ki-scene-custom.js"),
  "ki-scene-cutaway": () => import("./register/ki-scene-cutaway.js"),
  "ki-scene-cycle": () => import("./register/ki-scene-cycle.js"),
  "ki-scene-distribution": () => import("./register/ki-scene-distribution.js"),
  "ki-scene-exchange": () => import("./register/ki-scene-exchange.js"),
  "ki-scene-exponential": () => import("./register/ki-scene-exponential.js"),
  "ki-scene-flow": () => import("./register/ki-scene-flow.js"),
  "ki-scene-flow-volume": () => import("./register/ki-scene-flow-volume.js"),
  "ki-scene-funnel": () => import("./register/ki-scene-funnel.js"),
  "ki-scene-key-phrase": () => import("./register/ki-scene-key-phrase.js"),
  "ki-scene-ladder": () => import("./register/ki-scene-ladder.js"),
  "ki-scene-lens": () => import("./register/ki-scene-lens.js"),
  "ki-scene-lower-third": () => import("./register/ki-scene-lower-third.js"),
  "ki-scene-map": () => import("./register/ki-scene-map.js"),
  "ki-scene-myth-fact": () => import("./register/ki-scene-myth-fact.js"),
  "ki-scene-network": () => import("./register/ki-scene-network.js"),
  "ki-scene-part-whole": () => import("./register/ki-scene-part-whole.js"),
  "ki-scene-process": () => import("./register/ki-scene-process.js"),
  "ki-scene-quadrant": () => import("./register/ki-scene-quadrant.js"),
  "ki-scene-question-answer": () => import("./register/ki-scene-question-answer.js"),
  "ki-scene-ranking": () => import("./register/ki-scene-ranking.js"),
  "ki-scene-relationship": () => import("./register/ki-scene-relationship.js"),
  "ki-scene-sampling": () => import("./register/ki-scene-sampling.js"),
  "ki-scene-scale-ladder": () => import("./register/ki-scene-scale-ladder.js"),
  "ki-scene-slope": () => import("./register/ki-scene-slope.js"),
  "ki-scene-sorting": () => import("./register/ki-scene-sorting.js"),
  "ki-scene-stack": () => import("./register/ki-scene-stack.js"),
  "ki-scene-states": () => import("./register/ki-scene-states.js"),
  "ki-scene-stock-flow": () => import("./register/ki-scene-stock-flow.js"),
  "ki-scene-term": () => import("./register/ki-scene-term.js"),
  "ki-scene-timeline": () => import("./register/ki-scene-timeline.js"),
  "ki-scene-title-card": () => import("./register/ki-scene-title-card.js"),
  "ki-scene-token-stream": () => import("./register/ki-scene-token-stream.js"),
  "ki-scene-trace": () => import("./register/ki-scene-trace.js"),
  "ki-scene-tree": () => import("./register/ki-scene-tree.js"),
  "ki-scene-trend": () => import("./register/ki-scene-trend.js"),
  "ki-scene-ui-walkthrough": () => import("./register/ki-scene-ui-walkthrough.js"),
  "ki-scene-unit-chart": () => import("./register/ki-scene-unit-chart.js"),
  "ki-scene-venn": () => import("./register/ki-scene-venn.js"),
  "ki-scene-versus": () => import("./register/ki-scene-versus.js"),
  "ki-scene-waterfall": () => import("./register/ki-scene-waterfall.js"),
  "ki-scene-what-if": () => import("./register/ki-scene-what-if.js"),
};

let nonce;
let runtime;
let runtimePromise;

function loadRuntime() {
  runtimePromise ??= import('../dist/components/stencil-client.js').then(
    (module) => {
      runtime = module;
      if (nonce !== undefined) module.a(nonce);
    },
    (error) => {
      runtimePromise = undefined;
      throw error;
    },
  );
  return runtimePromise;
}

export function setNonce(value) {
  nonce = value;
  runtime?.a(value);
}

export async function applyPolyfills() {}

const definitions = new Map();
let excluded = new Set();

function define(tag) {
  if (!definitions.has(tag)) {
    const definition = Promise.all([loadRuntime(), modules[tag]()])
      .then(([, { default: Component }]) => {
        if (!excluded.has(tag) && !customElements.get(tag)) {
          customElements.define(tag, Component);
        }
      })
      .finally(() => definitions.delete(tag));
    definitions.set(tag, definition);
  }
  return definitions.get(tag);
}

let observer;
const observed = new WeakSet();

function watch(root) {
  if (observed.has(root)) return;
  observer ??= new MutationObserver((records) => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) if (node.nodeType === 1) void scan(node);
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  observed.add(root);
}

function watchShadow(host) {
  const root = host.shadowRoot;
  if (root && !observed.has(root)) {
    watch(root);
    return scan(root);
  }
}

async function scan(root) {
  const definitions = [];
  const visit = (element) => {
    const tag = element.localName;
    if (!Object.hasOwn(modules, tag) || excluded.has(tag)) return;

    if (customElements.get(tag)) definitions.push(watchShadow(element));
    else definitions.push(define(tag).then(() => watchShadow(element)));
  };
  if (root.nodeType === 1) visit(root);
  for (const element of root.querySelectorAll('*')) visit(element);
  await Promise.all(definitions);
}

export async function defineCustomElements(_win, options = {}) {
  if (typeof document === 'undefined') return;
  excluded = new Set(options.exclude ?? []);
  await observeRoot(document);
}

export async function observeRoot(root) {
  if (typeof document === 'undefined') return;
  watch(root);
  await scan(root);
}
