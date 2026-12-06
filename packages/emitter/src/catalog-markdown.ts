import type { Catalog } from '@kimen/catalog';

import { resolveEntries, versionStamp } from './issues.js';
import { componentBlock } from './prompt.js';

/** Formats an effective catalog as deterministic Markdown for consumer-owned agent docs. */
export function formatCatalogMarkdown(catalog: Catalog): string {
  const entries = resolveEntries(catalog);
  if (!entries.ok) throw new TypeError(entries.issues.map(({ message }) => message).join('\n'));
  return [
    '# Kimen component catalog',
    '',
    `Catalog contract (${versionStamp(catalog)}).`,
    '',
    ...entries.artifact.flatMap(([tag, entry]) => [
      `## \`<${tag}>\``,
      ...componentBlock(tag, entry, false, true, { omitEmpty: true }).slice(1),
      '',
    ]),
  ].join('\n');
}
