// @spec:301-catalog-host-options
import { readFileSync } from 'node:fs';
import {
  type CatalogEntry,
  type CatalogPropGuidance,
  catalogData,
  NATIVE_PRIMITIVE_TAGS,
} from '@kimen/catalog';
import { expect, it } from 'vitest';
import { catalogPrompt, restrictCatalog } from '../src/prop-aware-prompt.js';

interface Approval {
  readonly text: string;
  readonly binds: readonly string[];
  readonly closedSafe?: boolean;
}

const approvals = (
  JSON.parse(
    readFileSync(new URL('../../catalog/scripts/prop-guidance.json', import.meta.url), 'utf8'),
  ) as { $allow: Record<string, Record<string, readonly Approval[]>> }
).$allow;

function emittedProse(artifact: string, entry: CatalogEntry): CatalogPropGuidance[] {
  const block = artifact.split(`### <${entry.tag}>\n`)[1]?.split('\n## Example')[0];
  const fields = new Map<string, string>();
  let section = '';
  let field = 'description';
  const lines = block?.trimEnd().split('\n') ?? [];
  if (NATIVE_PRIMITIVE_TAGS.includes(entry.tag)) {
    // The formatter emits one generated native-element label after component
    // prose and before the structural sections, even if the prose is empty.
    const firstSection = lines.findIndex((line) => /^- (?:Props|Slots|Events|Plots)\b/u.test(line));
    lines.splice((firstSection < 0 ? lines.length : firstSection) - 1, 1);
  }
  for (const line of lines) {
    const header = /^- (Props|Slots|Events|Plots)\b/u.exec(line)?.[1];
    if (header !== undefined) {
      section = header.toLowerCase();
      field = '';
      continue;
    }
    const item = /^ {2}- `([^`]+)`/u.exec(line)?.[1];
    const usage = /^- (Use when|Avoid when): /u.exec(line);
    if (item !== undefined) {
      field = `${section}.${item === '"" (default)' ? '' : item}`;
      const start = line.indexOf(' — ');
      if (start >= 0) fields.set(field, line.slice(start + 3));
    } else if (usage !== null) {
      field = usage[1] === 'Use when' ? 'whenToUse' : 'whenNotToUse';
      fields.set(field, line.slice(usage[0].length));
    } else if (field && line) {
      const current = fields.get(field);
      fields.set(field, current === undefined ? line : `${current}\n${line}`);
    }
  }
  return [...fields].flatMap(([field, text]) =>
    text
      .trim()
      .split(/(?<=[.!?])\s+/u)
      .filter(Boolean)
      .map((text) => ({ field, text, props: [] })),
  );
}

it('S1 S9 checks every stock and consumer single and pair removal in both prompt modes', () => {
  const failures: string[] = [];
  let checked = 0;
  let survivors = 0;
  let removals = 0;
  let propsChecked = 0;
  for (const [stockTag, stock] of Object.entries(catalogData.components)) {
    const names = Object.keys(stock.props);
    propsChecked += names.length;
    const pairs = names.flatMap((name, index) =>
      names.slice(index + 1).map((other) => [name, other]),
    );
    const combinations = [...names.map((name) => [name]), ...pairs];
    removals += combinations.length;
    const proofs = Object.entries(approvals[stockTag] ?? {}).flatMap(([field, rows]) =>
      rows.map(({ text, binds, closedSafe }) => ({ field, text, props: binds, closedSafe })),
    );
    const consumer: CatalogEntry = {
      ...stock,
      tag: 'demo-allowlist',
      description: `${stock.description} Supply the web address where activation should go. Choose the dimensions that fit the page. Put each item in a paragraph.`,
      guidanceProps: names,
      propGuidance: proofs,
    };
    for (const removed of combinations) {
      const props = Object.fromEntries(
        Object.entries(stock.props).filter(([name]) => !removed.includes(name)),
      );
      for (const source of [stock, consumer]) {
        const entry = { ...source, props };
        const catalog = restrictCatalog(catalogData, { [entry.tag]: entry });
        for (const closedTree of [false, true]) {
          for (const verbosity of [undefined, 'compact'] as const) {
            for (const guidance of [undefined, 'available-props'] as const) {
              const result = catalogPrompt(catalog, { closedTree, verbosity, guidance });
              checked += 1;
              if (!result.ok) {
                if (result.issues[0]?.code !== 'empty-subset')
                  failures.push(JSON.stringify(result.issues));
                continue;
              }
              for (const { field, text } of emittedProse(result.artifact, entry)) {
                survivors += 1;
                if (
                  !proofs.some(
                    (proof) =>
                      proof.field === field &&
                      proof.text === text &&
                      (!closedTree || proof.closedSafe === true) &&
                      proof.props.every((name) => Object.hasOwn(props, name)),
                  )
                ) {
                  failures.push(
                    `${entry.tag} without ${removed.join(', ')} (closed=${String(closedTree)}): ${field} ${text}`,
                  );
                }
              }
            }
          }
        }
      }
    }
  }
  // The train adds ToolCall passive and Textarea maxlengthMode. Dialog adds description.
  // ColorPicker and FileUpload add customError.
  expect(propsChecked).toBe(1512);
  expect(removals).toBeGreaterThan(propsChecked);
  expect(checked).toBe(removals * 16);
  expect(survivors).toBeGreaterThan(0);
  expect(failures).toEqual([]);
  console.log(
    `Prompt allowlist: ${String(removals)} removal sets, ${String(checked)} artifacts, ${String(survivors)} reviewed sentences retained`,
  );
  // The sweep is exhaustive: every stock and consumer component, every single
  // and pair removal, both tree modes, verbosities and guidance modes. It runs
  // in about 9 s alone but exceeded 30 s on a merge-queue runner under the
  // parallel core suite, so give it room rather than sample it.
}, 300_000);
