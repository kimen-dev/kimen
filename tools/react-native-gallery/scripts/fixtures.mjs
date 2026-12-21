import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { build } from 'esbuild';
import { parseFragment } from 'parse5';
import ts from 'typescript';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Reuse the Elements fixture registry during gallery generation.
import { componentRegistrationPlugin } from '../../../packages/elements/scripts/component-registration-plugin.mjs';

const camel = (name) => name.replaceAll(/-([a-z])/gu, (_, letter) => letter.toUpperCase());
export const componentName = (tag) => camel(tag).replace(/^k/u, 'K');
const nonContent = new Set(['style', 'script', 'video', 'audio', 'template']);
const textTags = new Set([
  'a',
  'abbr',
  'b',
  'code',
  'em',
  'label',
  'small',
  'span',
  'strong',
  'time',
]);
const buttonSlotGlyphs = new Map([
  ['+', 'plus'],
  ['>', 'chevron-right'],
]);
const controlGlyphs = new Map([
  ['M9 3h2v6h6v2h-6v6H9v-6H3V9h6z', 'plus'],
  ['M12 3v18M3 12h18', 'plus'],
  ['M6 3h12v18l-6-4-6 4z', 'bookmark'],
  ['M2 3h12v2H2zm0 4h12v2H2zm0 4h12v2H2z', 'list'],
  ['M2 2h4v12H2zm6 0h6v7H8z', 'layout-dashboard'],
]);
const headingTag = /^h[1-6]$/u;
const svgGeometry = new Map([
  ['path', ['d']],
  ['circle', ['cx', 'cy', 'r']],
  ['rect', ['x', 'y', 'width', 'height', 'rx', 'ry']],
]);
// Keep the web pixel-test fixture intact while demonstrating a realistic offline portrait on native.
const nativeAvatarPortrait = `data:image/jpeg;base64,${readFileSync(new URL('../assets/avatar-portrait.jpg', import.meta.url)).toString('base64')}`;
const deprecatedVariants = new Set(['ki-button', 'ki-icon-button', 'ki-fab']);
const normalize = (text) => text.replaceAll(/\s+/gu, ' ').trim();
const attr = (node) =>
  Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
const textOf = (node) => normalize(node.value ?? (node.childNodes ?? []).map(textOf).join(' '));
const children = (node) => node.childNodes ?? [];

function portableContracts(tags, native) {
  return Object.fromEntries(
    tags.map((tag) => {
      const path = join(native, 'src/generated', `${tag}.ts`);
      const file = ts.createSourceFile(
        path,
        readFileSync(path, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
      );
      const contract = file.statements.find(
        (node) =>
          ts.isInterfaceDeclaration(node) && node.name.text === `${componentName(tag)}Props`,
      );
      if (!contract) throw new Error(`Missing native prop contract for ${tag}`);
      return [
        tag,
        new Map(
          contract.members
            .filter(ts.isPropertySignature)
            .map((member) => [
              member.name.getText(file),
              { type: member.type, required: !member.questionToken },
            ]),
        ),
      ];
    }),
  );
}

function literal(type, value, parsers) {
  if (!type) return undefined;
  if (ts.isUnionTypeNode(type)) {
    // Prefer a concrete type to a string escape hatch (e.g. number | string).
    for (const item of [...type.types].sort(
      (a, b) =>
        Number(a.kind === ts.SyntaxKind.StringKeyword) -
        Number(b.kind === ts.SyntaxKind.StringKeyword),
    )) {
      const match = literal(item, value, parsers);
      if (match !== undefined) return match;
    }
  }
  if (ts.isLiteralTypeNode(type) && ts.isStringLiteral(type.literal) && type.literal.text === value)
    return value;
  if (ts.isTypeReferenceNode(type) && type.typeName.getText() === 'Intl.NumberFormatOptions')
    return parsers.readNumberFormat(value);
  if (ts.isArrayTypeNode(type) && type.elementType.kind === ts.SyntaxKind.StringKeyword) {
    try {
      const items = JSON.parse(value);
      if (Array.isArray(items) && items.every((item) => typeof item === 'string')) return items;
    } catch {
      return undefined;
    }
  }
  if (type.kind === ts.SyntaxKind.StringKeyword) return value;
  if (type.kind === ts.SyntaxKind.BooleanKeyword && ['', 'true', 'false'].includes(value))
    return value !== 'false';
  if (type.kind === ts.SyntaxKind.NumberKeyword) return parsers.readNumberAttribute(value);
  return undefined;
}

function tableData(table) {
  const section = (name) => children(table).find((node) => node.tagName === name);
  const caption = section('caption');
  const header = children(section('thead') ?? {}).find((node) => node.tagName === 'tr');
  const rowHeaderColumns = new Set();
  const columns = children(header ?? {})
    .filter((node) => node.tagName === 'th')
    .map((node) => {
      const props = attr(node);
      return {
        label: textOf(node),
        sortKey: props['data-sort'],
        sortDirection: props['aria-sort'],
        numeric: 'data-numeric' in props,
      };
    });
  const rows = (name) =>
    children(section(name) ?? {})
      .filter((node) => node.tagName === 'tr')
      .map((node) => {
        const cells = children(node).filter((cell) => ['th', 'td'].includes(cell.tagName));
        const rowHeader = cells.findIndex(
          (cell) => cell.tagName === 'th' && attr(cell).scope === 'row',
        );
        if (name === 'tbody' && rowHeader >= 0) rowHeaderColumns.add(rowHeader);
        return {
          dataKey: attr(node)['data-key'],
          cells: cells.map(textOf),
          rowHeaderLabel: rowHeader < 0 ? undefined : textOf(cells[rowHeader]),
          selected: attr(node)['aria-selected'] === 'true',
        };
      });
  const body = rows('tbody');
  return {
    caption: caption ? textOf(caption) : undefined,
    columns: columns.map((column, index) =>
      rowHeaderColumns.has(index) ? { ...column, rowHeader: true } : column,
    ),
    rows: body,
    footer: rows('tfoot'),
  };
}

function markdownText(blocks, plainText) {
  return blocks.flatMap((block) => {
    switch (block.type) {
      case 'code':
        return block.text.split('\n').filter((line) => line.trim());
      case 'literal':
        return [block.raw];
      case 'note':
      case 'blockquote':
        return markdownText(block.tokens, plainText);
      case 'list':
        return block.items.flatMap(({ tokens }) => markdownText(tokens, plainText));
      case 'table':
        return [block.header, ...block.rows].flatMap((row) => row.map(plainText));
      case 'heading':
      case 'paragraph':
        return block.tokens.map((token) => plainText([token])).filter((text) => text.trim());
      default:
        return [];
    }
  });
}

function compileFragment(html, subject, contracts, manifest, chartData) {
  const fragment = parseFragment(html);
  const cases = [];
  const tags = new Set(Object.keys(contracts));
  const contains = (node) => node.tagName === subject || children(node).some(contains);
  const anchors = new Map();
  const citationSources = [];
  const citationOrder = new Set();
  function collectReferences(node) {
    const attributes = attr(node);
    if (attributes.id)
      anchors.set(attributes.id, attributes['aria-label'] ?? attributes.label ?? textOf(node));
    if (subject === 'ki-citation' && node.tagName === 'ki-source') {
      const id = attributes['source-id'] ?? attributes.id;
      const sourceTitle = attributes['source-title'] ?? attributes.title ?? textOf(node);
      if (id && sourceTitle)
        citationSources.push({
          id,
          sourceTitle,
          href: attributes.href,
          snippet: attributes.snippet,
        });
    }
    if (subject === 'ki-citation' && node.tagName === 'ki-citation') {
      const reference = attributes['citation-ref'] ?? attributes.ref;
      if (reference) citationOrder.add(reference);
    }
    for (const child of children(node)) collectReferences(child);
  }
  collectReferences(fragment);
  const trigger = (label) => ({ tag: 'trigger', props: { label }, children: [], slots: {} });

  function project(node) {
    if (node.nodeName === '#text') return normalize(node.value) || null;
    const tag = node.tagName;
    if (!tag || nonContent.has(tag)) return null;
    const attributes = attr(node);
    if (!tags.has(tag)) {
      if (tag === 'svg') {
        const shapes = children(node).flatMap((child) => {
          const names = svgGeometry.get(child.tagName);
          if (!names) return [];
          const { fill, stroke, 'stroke-width': strokeWidth, ...geometry } = attr(child);
          return [
            {
              tag: child.tagName,
              fill,
              stroke,
              strokeWidth,
              geometry: Object.fromEntries(
                Object.entries(geometry).filter(([name]) => names.includes(name)),
              ),
            },
          ];
        });
        return shapes.length
          ? {
              tag: 'svg',
              props: {
                viewBox: attributes.viewBox,
                width: /^\d+(?:\.\d+)?$/u.test(attributes.width ?? '')
                  ? Number(attributes.width)
                  : undefined,
                height: /^\d+(?:\.\d+)?$/u.test(attributes.height ?? '')
                  ? Number(attributes.height)
                  : undefined,
                fill: attributes.fill,
                stroke: attributes.stroke,
                strokeWidth: attributes['stroke-width'],
                shapes,
              },
              children: [],
              slots: {},
            }
          : null;
      }
      if (tag === 'br') return '\n';
      if (tag === 'button') return trigger(attributes['aria-label'] ?? textOf(node));
      if (subject === 'ki-pagination' && tag === 'a' && attributes.href)
        return {
          tag: 'ki-button',
          props: {
            href: attributes.href,
            current: attributes['aria-current'] === 'page',
            variant: 'quaternary',
          },
          children: [textOf(node)],
          slots: {},
        };
      if (tag === 'a' && attributes.href)
        return {
          tag: 'ki-link',
          props: { href: attributes.href },
          children: children(node)
            .map(project)
            .filter((child) => child !== null),
          slots: {},
        };
      if (tag === 'img' && attributes.src)
        return {
          tag: 'image',
          props: { uri: attributes.src, label: attributes.alt },
          children: [],
          slots: {},
        };
      if (tag === 'table') return { tag: 'table', props: tableData(node), children: [], slots: {} };
      const nested = children(node)
        .map(project)
        .filter((child) => child !== null);
      if (!nested.length) return null;
      if (node.parentNode?.tagName === 'ki-carousel-item' && (tag === 'strong' || tag === 'span'))
        return {
          tag: tag === 'strong' ? 'strong' : 'group',
          props: {},
          slots: {},
          children: nested,
        };
      if (tag === 'code' && ['ki-description', 'ki-description-list'].includes(subject))
        return { tag: 'code', props: {}, slots: {}, children: nested };
      if (textTags.has(tag) && nested.every((child) => typeof child === 'string'))
        return nested.join(' ');
      if (headingTag.test(tag)) return { tag: 'heading', props: {}, slots: {}, children: nested };
      return {
        tag: 'group',
        props: {
          ...(Object.hasOwn(attributes, 'data-grow') ? { grow: true } : {}),
          ...(tag === 'ol' ? { ordered: true } : {}),
        },
        slots: {},
        children: nested,
      };
    }

    const contract = contracts[tag];
    const props = {};
    for (const [name, value] of Object.entries(attributes)) {
      const prop =
        name === 'aria-label'
          ? ['accessibilityLabel', 'accessibleLabel', 'label'].find((key) => contract.has(key))
          : camel(name);
      const parsed = literal(contract.get(prop)?.type, value, chartData);
      if (parsed !== undefined) props[prop] = parsed;
    }
    if (tag === 'ki-avatar' && props.src === chartData.avatarPortrait)
      props.src = nativeAvatarPortrait;
    // The meter's flat-bar gallery uses these four DTCG dimensions. Carry
    // their authored dp equivalents separately from portable component props.
    const tokenOverrides =
      tag === 'ki-meter'
        ? Object.fromEntries(
            [
              ...String(attributes.style ?? '').matchAll(
                /(?:^|;)\s*--(ki-meter-(?:track-radius|indicator-radius|track-edge-width|track-size)):\s*(\d+(?:\.\d+)?)px(?=\s*(?:;|$))/gu,
              ),
            ].map(([, name, value]) => [name, Number(value)]),
          )
        : {};
    const conversationDayOffsets = {};
    if (tag === 'ki-conversation-list' && attributes.items !== undefined) {
      const items = JSON.parse(attributes.items);
      props.itemsJson = JSON.stringify(
        items.map((item) => {
          const offset = chartData.fixtureDayOffsets.get(item.updated);
          if (offset === undefined) return item;
          conversationDayOffsets[item.id] = offset;
          return { ...item, updated: 0 };
        }),
      );
    }
    if (tag === 'ki-filter-bar') {
      props.filtersJson = attributes.filters;
      props.timeRangesJson = attributes['time-ranges'];
      props.valueJson = attributes.value;
    }
    if (deprecatedVariants.has(tag) && props.variant === 'tertiary') props.variant = 'secondary';
    if (tag === 'ki-chart') {
      const name = attributes['data-example'];
      const fixture = Object.hasOwn(chartData.chartExamples, name)
        ? chartData.chartExamples[name]
        : Object.hasOwn(chartData.advancedCharts, props.type)
          ? chartData.advancedCharts[props.type]
          : undefined;
      for (const [key, value] of Object.entries(fixture ?? {})) {
        if (contract.has(key)) props[key] = value;
      }
    }
    if (tag === 'ki-markdown') {
      const source = children(node)
        .map((child) => child.value ?? '')
        .join('')
        .trim();
      if (source) props.srcText ??= source;
    }
    if (tag === 'ki-tree-item')
      props.itemKey ??= attributes['data-key'] ?? attributes.value ?? textOf(node);
    if (tag === 'ki-citation') {
      props.citationRef ??= attributes.ref ?? textOf(node);
      props.citationSources = citationSources;
      props.citationOrder = [...citationOrder];
    }
    if (tag === 'ki-source') {
      props.sourceId ??= attributes.id;
      props.sourceTitle ??= attributes.title;
    }
    if (tag === 'ki-mobile-nav-item') props.iconName ??= attributes.icon ?? 'circle';
    if (tag === 'ki-stat' && props.label === 'Active surfaces')
      props.deltaFormat = { style: 'percent' };
    for (const [name, { type, required }] of contract) {
      if (!required || props[name] !== undefined || type.kind !== ts.SyntaxKind.StringKeyword)
        continue;
      const label =
        attributes['aria-label'] ?? attributes.title ?? attributes.heading ?? (textOf(node) || tag);
      props[name] = name === 'src' ? '' : label;
    }

    const slots = {};
    const content = [];
    for (const child of children(node)) {
      let entry =
        child.nodeName === '#text' &&
        (tag === 'ki-code-block' || (tag === 'ki-show-more' && props.variant === 'code'))
          ? child.value
          : tag === 'ki-timeline-item' && child.nodeName === '#text'
            ? child.value.replaceAll(/\s+/gu, ' ')
            : project(child);
      if (entry === null) continue;
      const slot = attr(child).slot;
      if (!slot && child.tagName === 'a' && entry.tag === 'ki-link') {
        if (tag === 'ki-link') {
          entry = {
            ...entry,
            props: {
              ...entry.props,
              ...(props.variant === undefined ? {} : { variant: props.variant }),
              ...(props.underline === undefined ? {} : { underline: props.underline }),
            },
          };
        } else if (
          [
            'ki-fab',
            'ki-fab-menu-item',
            'ki-breadcrumb-item',
            'ki-mobile-nav-item',
            'ki-tree-item',
          ].includes(tag)
        ) {
          props.href ??= entry.props.href;
          if (tag === 'ki-mobile-nav-item') {
            const current = attr(child)['aria-current'];
            props.current = current !== undefined && current !== 'false';
          }
          entry = textOf(child);
        } else if (tag === 'ki-source') {
          props.href ??= entry.props.href;
          props.sourceTitle ??= textOf(child);
        }
      }
      const controlIcon =
        tag === 'ki-icon-button' ||
        (tag === 'ki-fab' && slot === 'icon') ||
        (['ki-alert', 'ki-note'].includes(tag) && slot === 'icon') ||
        (tag === 'ki-segment' && slot === 'start');
      if (
        controlIcon &&
        entry.tag === 'svg' &&
        entry.props.shapes.length === 1 &&
        !(slot === 'selected' && entry.props.fill === 'currentColor')
      ) {
        const glyph = controlGlyphs.get(entry.props.shapes[0].geometry.d);
        if (glyph) entry = { ...entry, props: { ...entry.props, nativeGlyph: glyph } };
      }
      if (!slot) content.push(entry);
      else {
        const name = manifest[tag].slotNames?.[slot]?.name ?? camel(slot);
        const prop = [name, `${name}Slot`].find(
          (key) => contract.get(key)?.type?.getText() === 'ReactNode',
        );
        if (!prop) continue;
        if (
          entry.tag === 'trigger' &&
          ((tag === 'ki-alert' && prop === 'actions') || (tag === 'ki-toast' && prop === 'action'))
        ) {
          entry = {
            tag: 'ki-button',
            props: { size: 'sm', variant: tag === 'ki-toast' ? 'ghost' : 'secondary' },
            children: [entry.props.label],
            slots: {},
          };
        }
        const glyph =
          tag === 'ki-button' && (prop === 'start' || prop === 'end')
            ? buttonSlotGlyphs.get(entry)
            : undefined;
        (slots[prop] ??= []).push(
          glyph ? { tag: 'ki-icon', props: { name: glyph }, children: [], slots: {} } : entry,
        );
      }
    }
    if (tag === 'ki-timeline-item') {
      // Adjacent inline nodes share a text run; indentation at the edges is not content.
      for (let index = content.length - 1; index > 0; index--) {
        if (typeof content[index] === 'string' && typeof content[index - 1] === 'string') {
          content[index - 1] += content[index];
          content.splice(index, 1);
        }
      }
      const first = content[0];
      const last = content.at(-1);
      if (typeof first === 'string') content[0] = first.trimStart();
      if (typeof last === 'string') content[content.length - 1] = content.at(-1).trimEnd();
      if (content[0] === '') content.shift();
      if (content.at(-1) === '') content.pop();
    }
    if (tag === 'ki-list-item' && slots.end?.length === 1) {
      const [action] = slots.end;
      if (action.tag === 'ki-switch' && !action.props.accessibilityLabel) {
        const label = content.filter((child) => typeof child === 'string').join(' ');
        if (label) action.props.accessibilityLabel = label;
      }
    }
    if (tag === 'ki-menu' && anchors.has(attributes.anchor))
      slots.anchor = [trigger(anchors.get(attributes.anchor))];
    if ((tag === 'ki-tooltip' || tag === 'ki-popover') && anchors.has(attributes.for))
      slots.for = [trigger(anchors.get(attributes.for))];
    if (tag === 'ki-icon-button' && !content.length)
      content.push({ tag: 'ki-icon', props: { name: 'plus' }, children: [], slots: {} });
    const clockOffset =
      tag === 'ki-relative-time' ? chartData.fixtureDateOffsets.get(props.date) : undefined;
    if (clockOffset !== undefined) delete props.date;
    const expectedText =
      tag === 'ki-markdown' && typeof props.srcText === 'string'
        ? markdownText(chartData.parseMarkdown(props.srcText, false), chartData.inlinePlainText)
        : undefined;
    return {
      tag,
      props,
      slots,
      children: contract.has('children') ? content : [],
      ...(['rtl', 'ltr'].includes(attributes.dir) ? { direction: attributes.dir } : {}),
      ...(tag === 'ki-input' && attributes.name ? { fieldName: attributes.name } : {}),
      ...(tag === 'ki-icon-button' && ['good', 'bad'].includes(attributes['data-message-action'])
        ? { messageAction: attributes['data-message-action'] }
        : {}),
      ...(clockOffset === undefined ? {} : { clockOffset }),
      ...(Object.keys(conversationDayOffsets).length ? { conversationDayOffsets } : {}),
      ...(expectedText === undefined ? {} : { expectedText }),
      ...(Object.keys(tokenOverrides).length ? { tokenOverrides } : {}),
    };
  }

  function visit(node) {
    if (tags.has(node.tagName) && contains(node)) {
      cases.push(project(node));
    } else {
      for (const child of children(node)) visit(child);
    }
  }
  visit(fragment);
  return cases;
}

export async function collectFixtures(
  manifest,
  native,
  elements,
  referenceTime = Date.UTC(2026, 10, 20, 12),
) {
  const hillsSvg = join(elements, 'src/components/ki-image/fixtures/hills.svg');
  const tags = Object.keys(manifest);
  const contracts = portableContracts(tags, native);
  const sources = tags.map((tag) => {
    const file = join(elements, 'src/components', tag, 'gallery.ts');
    if (!existsSync(file)) throw new Error(`Missing existing fixture for ${tag}`);
    return file;
  });
  const registrations = componentRegistrationPlugin({ workspaceRoot: join(elements, '../..') });
  const { outputFiles } = await build({
    stdin: {
      contents: [
        ...sources.map(
          (file, index) => `import * as fixture${index} from ${JSON.stringify(file)};`,
        ),
        `export * from ${JSON.stringify(join(elements, 'src/components/ki-chart/chart-example.ts'))};`,
        `export { avatarPortrait } from ${JSON.stringify(join(elements, 'browser-tests/visual/fixtures.ts'))};`,
        `export { readNumberAttribute, readNumberFormat } from ${JSON.stringify(join(elements, 'src/components/ki-number-input/ki-number-input.numeric.ts'))};`,
        `export { parseMarkdown, inlinePlainText } from ${JSON.stringify(join(elements, 'src/components/ki-markdown/ki-markdown.behavior.ts'))};`,
        `export const fixtures = [${sources.map((_, index) => `fixture${index}`).join(', ')}];`,
      ].join('\n'),
      resolveDir: elements,
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    define: { Date: 'GalleryFixtureDate' },
    banner: {
      js: `
const fixtureDateOffsets = new Map();
const fixtureDayOffsets = new Map();
const reference = new Date(${referenceTime});
const calendarDay = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
class GalleryFixtureDate extends Date {
  constructor(...parts) {
    super(...(parts.length ? parts : [${referenceTime}]));
    this.relative = parts.length === 0;
  }
  static now() {
    return ${referenceTime};
  }
  toISOString() {
    const value = super.toISOString();
    fixtureDateOffsets.set(value, super.getTime() - ${referenceTime});
    return value;
  }
  getTime() {
    const value = super.getTime();
    if (this.relative) {
      fixtureDayOffsets.set(value, (calendarDay(this) - calendarDay(reference)) / 86400000);
    }
    return value;
  }
}
export { fixtureDateOffsets, fixtureDayOffsets };
`,
    },
    plugins: [
      {
        name: 'fixture-build-only',
        setup(builder) {
          builder.onResolve({ filter: /^virtual:kimen-component-registrations$/ }, ({ path }) => ({
            path,
            namespace: registrations.name,
          }));
          builder.onLoad({ filter: /.*/, namespace: registrations.name }, async ({ path }) => ({
            contents: await registrations.load(registrations.resolveId(path)),
            resolveDir: elements,
          }));
          builder.onResolve({ filter: /(?:\/icons\/|\?raw$|^vitest\/browser$)/ }, (args) => ({
            path: args.path,
            namespace: 'browser-only',
          }));
          builder.onLoad({ filter: /gallery\.ts$/ }, (args) => ({
            loader: 'ts',
            resolveDir: dirname(args.path),
            contents: readFileSync(args.path, 'utf8').replaceAll(
              /new URL\('([^']+\.svg)\?no-inline', import\.meta\.url\)\.href/gu,
              (_, asset) => {
                const path = join(dirname(args.path), asset);
                if (path === hillsSvg) return JSON.stringify('metro-asset:hills');
                const bytes = readFileSync(path);
                return JSON.stringify(`data:image/svg+xml;base64,${bytes.toString('base64')}`);
              },
            ),
          }));
          builder.onLoad({ filter: /.*/, namespace: 'browser-only' }, () => ({
            contents:
              'export default ""; export const page = undefined, userEvent = undefined, commands = undefined, server = undefined;',
          }));
        },
      },
    ],
  });
  const module = await import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`
  );
  return Object.fromEntries(
    tags.map((tag, index) => {
      // Named fixture variants reuse the default HTML in some galleries.
      const variants = new Set(
        Object.values(module.fixtures[index])
          .map((fixture) => fixture?.html)
          .filter((html) => typeof html === 'string'),
      );
      const examples = [...variants].flatMap((html) =>
        compileFragment(html, tag, contracts, manifest, module),
      );
      if (tag === 'ki-tree-item') {
        const selection = examples.find((example) => example.props.label === 'Documentation');
        const branch = selection?.children.find((child) => child.tag === 'ki-tree-item');
        const route = branch?.children.find(
          (child) => child.tag === 'ki-tree-item' && child.props.href,
        );
        if (route) {
          branch.children = branch.children.filter((child) => child !== route);
          examples.push({
            ...selection,
            props: { ...selection.props, label: 'Documentation links', selection: 'none' },
            children: [
              {
                ...branch,
                children: [...branch.children.filter((child) => typeof child === 'string'), route],
              },
            ],
          });
        }
      }
      if (!examples.length) throw new Error(`No portable fixture renders ${tag}`);
      return [
        tag,
        [...new Map(examples.map((example) => [JSON.stringify(example), example])).values()],
      ];
    }),
  );
}
