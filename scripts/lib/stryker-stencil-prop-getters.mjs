import { declareValuePlugin, PluginKind } from '@stryker-mutator/api/plugin';

// Stryker ignorer for the elements mutation run (stryker.elements.config.mjs).
//
// Stencil reads the default of a @Prop() getter from the first `return` among
// the top-level statements of its body, and its compiler throws when there is
// none (parsePropDecorator, @stencil/core 4.45: "Cannot read properties of
// undefined (reading 'expression')"). Stryker's BlockStatement mutant wraps a
// body in `if (stryMutAct_…(id)) {} else { … }`, which leaves no top-level
// `return`, so the instrumented build stopped at the first @Prop() getter and
// the weekly run never reached its tests.
//
// An ignored node takes everything below it, and Stryker never mutates
// decorators or types, so ignoring the getter leaves exactly its body
// unmutated. Its setter and every other member are mutated as before.

export const STENCIL_PROP_GETTER_IGNORER = 'stencil-prop-getter';

export const STENCIL_PROP_GETTER_REASON =
  "Stencil reads a @Prop() getter's default from a top-level return, which a mutant switch hides";

const isPropDecorator = ({ expression }) =>
  expression.type === 'CallExpression' &&
  expression.callee.type === 'Identifier' &&
  expression.callee.name === 'Prop';

const isPropGetter = ({ node }) =>
  node.type === 'ClassMethod' &&
  node.kind === 'get' &&
  (node.decorators ?? []).some(isPropDecorator);

export const stencilPropGetterIgnorer = {
  shouldIgnore: (path) => (isPropGetter(path) ? STENCIL_PROP_GETTER_REASON : undefined),
};

export const strykerPlugins = [
  declareValuePlugin(PluginKind.Ignore, STENCIL_PROP_GETTER_IGNORER, stencilPropGetterIgnorer),
];
