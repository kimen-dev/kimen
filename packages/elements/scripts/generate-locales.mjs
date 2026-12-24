#!/usr/bin/env node
// Locale packs (spec 322). Two kinds of output:
// - src/locales/en.ts: the English text of every built-in string, read from
//   the documented defaults of the component contract (generated/docs.json),
//   so the components stay the one source of English. It is committed.
// - locales/ (not committed): the consumable modules. `_registry.mjs` is the
//   shared registry (src/utils/locale-registry.ts, transpiled), `_<tag>.js`
//   the data of each src/locales/<tag>.ts, `<tag>.js` the registering module
//   of every pack, and `index.js` the public API.
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const elements = new URL('../', import.meta.url);

// A built-in string is a string property whose name says it is text and whose
// documented default is a non-empty literal. A `string | undefined` property
// counts when it documents such a default (its English is then the default).
const TEXT_NAME = /(?:Label|Text|Message|Error)$|^(?:label|heading|placeholder)$/u;
// Text properties that do not end in one of those names.
const TEXT_NAMES = new Set([
  'carouselRoleDescription',
  'slideRoleDescription',
  'reorderHelp',
  'reorderAnnouncement',
  'labelTemplate',
  'suggestionCountPlural',
  'suggestionCountSingular',
  'newStepType',
  'audioTitle',
]);
// Text a component writes that no `string` property documents, by tag.
// `ki-textarea` writes its three validation messages itself (the maximum one
// is typed `string | undefined`); ki-textarea.form.ts keeps the same English
// and ki-textarea.form.spec.ts compares them. The native table names its sort
// direction with the two props of KiTableContent, which the web table has not;
// the native time input, tree item and user menu carry host-only labels. The
// timeline item types its text `string | undefined` without a default the docs
// carry. The board column writes its singular wording itself (its three
// `singular*Label` props default to undefined) and the message names its
// three roles itself; ki-board-column.text.ts and ki-message.behavior.ts keep
// the same English and code-text.spec.ts compares them.
// The `*One` entries of counted strings have no property: the component
// writes them for a count of one, and the packs translate them.
const EXTRA_TEXT = {
  'ki-board-column': {
    singularCountLabel: '{count} card',
    singularLimitLabel: '{count} card, limit {limit}',
    singularOverLimitLabel: '{count} card, limit {limit}, over limit',
  },
  'ki-data-table': { selectionCountLabelOne: '{count} selected' },
  'ki-filter-bar': { resultsLabelOne: '{count} result' },
  'ki-mobile-nav-item': { countLabelOne: '{count} new' },
  'ki-pagination': { statusLabelOne: 'Showing {shown} of {total} result' },
  'ki-plan': { countLabelOne: '{done} of {total} done' },
  'ki-sidebar-item': { countLabelOne: '{label}, {count} new' },
  'ki-stack-trace': { showInternalLabelOne: 'Show {count} internal frame' },
  'ki-message': {
    assistantAuthor: 'Assistant said',
    eventAuthor: 'System event',
    userAuthor: 'You said',
  },
  'ki-table': { ascendingLabel: 'Ascending', descendingLabel: 'Descending' },
  'ki-time-input': { closeLabel: 'Close' },
  'ki-timeline-item': { detailsLabel: 'Details' },
  'ki-tree-item': {
    collapseLabel: 'Collapse',
    expandLabel: 'Expand',
    levelLabel: 'Level {level}',
    moveDownLabel: 'Move down',
    moveInLabel: 'Move in',
    moveOutLabel: 'Move out',
    moveUpLabel: 'Move up',
    selectLabel: 'Select',
  },
  'ki-user-menu': { closeLabel: 'Close' },
  'ki-textarea': {
    maxlengthErrorText: 'Shorten the text to fit the character limit.',
    requiredText: 'Fill out this field.',
    tooShortText: 'Enter at least {min} characters.',
  },
};
// Properties that match but hold no words (none today), as `tag.prop`.
const NOT_TEXT = new Set();

// Built-in text the native components carry and the web components do not, so
// docs.json cannot list it. The English matches the native default.
const NATIVE_ONLY = {
  'ki-ai-label': { closeLabel: 'Close' },
  'ki-breadcrumb': { closeLabel: 'Close' },
  'ki-breadcrumb-item': { currentLabel: '{label}, current page' },
  'ki-chip-group': { moveEarlierLabel: 'Move earlier', moveLaterLabel: 'Move later' },
  'ki-citation': { closeLabel: 'Close' },
  'ki-combobox': { closeLabel: 'Close' },
  'ki-confirmation': { closeLabel: 'Close' },
  'ki-conversation': { replyAnnouncementLabel: 'Assistant replied' },
  'ki-conversation-list': { currentLabel: '{label}, current page' },
  'ki-file-card': { openLabel: 'Open' },
  'ki-filter-bar': { closeLabel: 'Close' },
  'ki-form': { requiredFieldLabel: 'Required' },
  'ki-markdown': { taskCheckedLabel: 'Checked', taskUncheckedLabel: 'Unchecked' },
  'ki-menu': { closeLabel: 'Close' },
  'ki-message': { showActionsLabel: 'Show reply actions' },
  'ki-mobile-nav-item': { fallbackLabel: 'Destination {destination}' },
  'ki-notification-center': { closeLabel: 'Close' },
  'ki-popover': { closeLabel: 'Close' },
  'ki-prompt-input': { closeLabel: 'Close' },
  'ki-select': { closeLabel: 'Close' },
  'ki-toolbar': { closeLabel: 'Close', overflowLabel: 'More actions' },
  'ki-tooltip': { closeLabel: 'Close' },
};

const LITERAL = /^'((?:[^'\\]|\\.)*)'$|^"((?:[^"\\]|\\.)*)"$/su;

/** `{ 'ki-alert': { dismissLabel: 'Dismiss' } }` from the component docs. */
export function deriveLocaleBase(docs) {
  const base = {};
  const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  for (const component of [...docs.components].sort((a, b) => byName(a.tag, b.tag))) {
    const entries = {};
    for (const prop of [...component.props].sort((a, b) => byName(a.name, b.name))) {
      if (prop.type !== 'string' && prop.type !== 'string | undefined') continue;
      if (!TEXT_NAME.test(prop.name) && !TEXT_NAMES.has(prop.name)) continue;
      if (NOT_TEXT.has(`${component.tag}.${prop.name}`)) continue;
      const literal = LITERAL.exec(prop.default ?? '');
      const text = literal && (literal[1] ?? literal[2]);
      if (!text) continue;
      if (text.includes('\\')) {
        throw new Error(`${component.tag}.${prop.name} default has an escape`);
      }
      entries[prop.name] = text;
    }
    Object.assign(entries, EXTRA_TEXT[component.tag], NATIVE_ONLY[component.tag]);
    if (Object.keys(entries).length > 0) {
      base[component.tag] = Object.fromEntries(
        Object.entries(entries).sort(([a], [b]) => byName(a, b)),
      );
    }
  }
  return base;
}

/** The text of src/locales/en.ts. */
export function englishModule(base) {
  return `// Generated by packages/elements/scripts/generate-locales.mjs from
// generated/docs.json. Do not edit.
import type { LocaleMessages } from '../utils/locale-registry';

const messages: LocaleMessages = ${JSON.stringify(base, null, 2)};

export default messages;
`;
}

const INDEX_DECLARATION = `export type LocaleMessages = Readonly<
  Record<string, Readonly<Record<string, string>>>
>;
/** Choose the language of built-in text for components with no nearer \`lang\`. */
export function setLocale(tag: string | undefined): void;
export function getLocale(): string | undefined;
/** Register the messages of one language; keys it omits stay English. */
export function registerLocale(tag: string, messages: LocaleMessages): void;
`;

const transpile = (source) =>
  ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;

/**
 * Write the consumable modules. `data` maps a language tag to the TypeScript
 * source of its messages (`en` included); `registry` is the registry source.
 */
export async function generateLocaleModules({ output, data, registry }) {
  if (data.en === undefined) throw new Error('The English base is missing');
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await writeFile(join(output, '_registry.mjs'), transpile(registry));
  // The wildcard export types every pack with one empty declaration.
  await writeFile(join(output, '_pack.d.ts'), 'export {};\n');
  for (const [tag, source] of Object.entries(data)) {
    await writeFile(join(output, `_${tag}.js`), transpile(source));
  }
  const importRegistry = "import { registerLocale } from './_registry.mjs';\n";
  await writeFile(
    join(output, 'index.js'),
    `import { getLocale, registerLocale as register, setLocale } from './_registry.mjs';\nimport en from './_en.js';\n\nregister('en', en);\n\nexport { getLocale, setLocale };\nexport function registerLocale(tag, messages) {\n  register(tag, messages);\n}\n`,
  );
  await writeFile(join(output, 'index.d.ts'), INDEX_DECLARATION);
  for (const tag of Object.keys(data)) {
    if (tag === 'en') continue;
    await writeFile(
      join(output, `${tag}.js`),
      `${importRegistry}import en from './_en.js';\nimport messages from './_${tag}.js';\n\nregisterLocale('en', en);\nregisterLocale(${JSON.stringify(tag)}, messages);\n`,
    );
    // A dynamic `import('@kimen/elements/locales/es')` is typed by this file.
    await writeFile(join(output, `${tag}.d.ts`), 'export {};\n');
  }
}

/** The language modules of a directory: `en.ts`, `es.ts`, `pt-br.ts`. */
export async function readLocaleData(directory = new URL('src/locales/', elements)) {
  const data = {};
  for (const name of (await readdir(directory)).sort()) {
    const match = /^([a-z]{2,3}(?:-[a-z0-9]+)*)\.ts$/u.exec(name);
    if (!match || name.endsWith('.spec.ts')) continue;
    data[match[1]] = await readFile(new URL(name, directory), 'utf8');
  }
  return data;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  // src/locales/en.ts is committed. A mutation sandbox derives docs.json from
  // instrumented sources, whose defaults no longer read as text, so it keeps
  // the committed English base instead of rewriting it.
  if (process.env['KIMEN_MUTATION_SANDBOX'] !== '1') {
    const docs = JSON.parse(await readFile(new URL('generated/docs.json', elements), 'utf8'));
    await writeFile(new URL('src/locales/en.ts', elements), englishModule(deriveLocaleBase(docs)));
  }
  await generateLocaleModules({
    output: fileURLToPath(new URL('locales/', elements)),
    data: await readLocaleData(),
    registry: await readFile(new URL('src/utils/locale-registry.ts', elements), 'utf8'),
  });
}
