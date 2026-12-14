import { Instrumenter } from '@stryker-mutator/instrumenter';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import elementsConfig from '../../stryker.elements.config.mjs';
import {
  STENCIL_PROP_GETTER_IGNORER,
  STENCIL_PROP_GETTER_REASON,
  stencilPropGetterIgnorer,
  strykerPlugins,
} from '../lib/stryker-stencil-prop-getters.mjs';

// The ignorer of the elements mutation run, driven through Stryker's own
// instrumenter. Stencil reads a @Prop() getter's default from a return among
// the top-level statements of its body and throws when there is none
// (parsePropDecorator); propGettersStencilCannotRead repeats that lookup on
// the instrumented code.

const component = [
  "import { Component, Prop, h } from '@stencil/core';",
  '',
  'const cached = () => undefined;',
  'const Memo = () => cached;',
  '',
  "@Component({ tag: 'ki-probe' })",
  'export class KiProbe {',
  '  private desired = false;',
  '  private loud = false;',
  '',
  "  @Prop() heading = 'Probe';",
  '',
  '  @Prop({ reflect: true, mutable: true })',
  '  get open(): boolean {',
  '    return this.desired;',
  '  }',
  '  set open(value: boolean) {',
  '    this.desired = value === true;',
  '  }',
  '',
  '  @Prop() get label(): string {',
  "    if (this.desired) return 'Open';",
  "    return 'Closed';",
  '  }',
  '',
  '  // Stencil reads the decorator of a getter only.',
  '  @Prop() set tone(value: string) {',
  "    this.loud = value === 'loud';",
  '  }',
  '  get tone(): string {',
  "    return this.loud ? 'loud' : 'soft';",
  '  }',
  '',
  '  @cached @Memo()',
  '  get summary(): string {',
  "    return this.desired ? 'open' : 'closed';",
  '  }',
  '',
  '  private get state(): string {',
  "    return this.desired ? 'open' : 'closed';",
  '  }',
  '',
  '  render() {',
  '    return <p>{this.state}</p>;',
  '  }',
  '}',
  '',
].join('\n');

// A Stryker logger that discards everything and reports every level off.
const silent = () => false;
const logger = Object.fromEntries(
  ['Trace', 'Debug', 'Info', 'Warn', 'Error', 'Fatal'].flatMap((level) => [
    [level.toLowerCase(), silent],
    [`is${level}Enabled`, silent],
  ]),
);

async function instrument(ignorers) {
  const { files, mutants } = await new Instrumenter(logger).instrument(
    [{ name: 'ki-probe.tsx', content: component, mutate: true }],
    { plugins: null, excludedMutations: [], ignorers },
  );
  return { code: files[0].content, mutants };
}

const parse = (code) =>
  ts.createSourceFile('ki-probe.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

const isProp = (decorator, source) =>
  ts.isCallExpression(decorator.expression) &&
  decorator.expression.expression.getText(source) === 'Prop';

/** The @Prop() getters whose body has no top-level return, which Stencil cannot compile. */
function propGettersStencilCannotRead(code) {
  const source = parse(code);
  const names = [];
  const visit = (node) => {
    if (
      ts.isGetAccessor(node) &&
      (ts.getDecorators(node) ?? []).some((decorator) => isProp(decorator, source)) &&
      !node.body.statements.some(ts.isReturnStatement)
    ) {
      names.push(node.name.getText(source));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return names;
}

/**
 * The statuses of the mutants in each member of the probe: `get open {}` is
 * the getter's body, `get open` the rest of it (decorator and signature).
 */
function statusesByMember(mutants) {
  const source = parse(component);
  const regions = [];
  const visit = (node) => {
    if (ts.isClassElement(node) && node.name) {
      const kind = ts.isGetAccessor(node) ? 'get ' : ts.isSetAccessor(node) ? 'set ' : '';
      const label = `${kind}${node.name.getText(source)}`;
      if (node.body) {
        regions.push({
          label: `${label} {}`,
          start: node.body.getStart(source),
          end: node.body.end,
        });
      }
      regions.push({ label, start: node.getStart(source), end: node.end });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  const statuses = {};
  for (const { location, status } of mutants) {
    const at = source.getPositionOfLineAndCharacter(location.start.line, location.start.column);
    const { label } = regions.find(({ start, end }) => start <= at && at < end) ?? {
      label: 'outside the members',
    };
    (statuses[label] ??= new Set()).add(status ?? 'placed');
  }
  return Object.fromEntries(Object.entries(statuses).map(([label, set]) => [label, [...set]]));
}

describe('stryker-stencil-prop-getters', () => {
  it('is the one Ignore plugin the elements mutation config names', () => {
    expect(strykerPlugins).toEqual([
      { kind: 'Ignore', name: 'stencil-prop-getter', value: stencilPropGetterIgnorer },
    ]);
    expect(elementsConfig.ignorers).toEqual([STENCIL_PROP_GETTER_IGNORER]);
  });

  it('a mutant switch hides the return Stencil reads from every @Prop() getter', async () => {
    const { code } = await instrument([]);

    expect(propGettersStencilCannotRead(component)).toEqual([]);
    expect(propGettersStencilCannotRead(code)).toEqual(['open', 'label']);
  });

  it('with the ignorer every @Prop() getter keeps its top-level return', async () => {
    const { code } = await instrument([stencilPropGetterIgnorer]);

    expect(propGettersStencilCannotRead(code)).toEqual([]);
  });

  it('ignores only what @Prop() getter bodies hold, and says why', async () => {
    const { mutants } = await instrument([stencilPropGetterIgnorer]);
    const statuses = statusesByMember(mutants);

    expect(
      Object.keys(statuses)
        .filter((member) => statuses[member].includes('Ignored'))
        .sort(),
    ).toEqual(['get label {}', 'get open {}']);
    expect(statuses).toMatchObject({
      desired: ['placed'],
      heading: ['placed'],
      'get open {}': ['Ignored'],
      'set open {}': ['placed'],
      'get label {}': ['Ignored'],
      'set tone {}': ['placed'],
      'get tone {}': ['placed'],
      'get summary {}': ['placed'],
      'get state {}': ['placed'],
      'render {}': ['placed'],
    });
    expect(
      new Set(mutants.filter(({ status }) => status).map(({ statusReason }) => statusReason)),
    ).toEqual(new Set([STENCIL_PROP_GETTER_REASON]));
  });
});
