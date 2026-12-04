import { Build } from '@stencil/core';
import { anchorChild } from '../../utils/anchor-child';
import { orderSources } from './sources-model';
import { readSourceUrl } from './sources-url';

const SOURCE = 'ki-source';
const SOURCES = 'ki-sources';
const CITATION = 'ki-citation';
const citationReference = (host: Element) =>
  host.getAttribute('ref') ?? host.getAttribute('data-ki-citation-ref') ?? '';
const SCOPE_ELEMENTS = [SOURCE, SOURCES, CITATION, 'base'].join(',');
const sourceScopeKey = Symbol.for('kimen.sources.render-scope.v1');

type ReferenceGroup = symbol | undefined;
type ScopedElement = Element & { [sourceScopeKey]?: symbol };

function referenceGroup(element: ScopedElement): ReferenceGroup {
  return element[sourceScopeKey];
}

interface SourceDefinition {
  href?: string;
  domain?: string;
  id: string;
  title: string;
  snippet: string;
  authored?: { element: HTMLElement; anchor: HTMLAnchorElement };
}

export interface NumberedSource extends SourceDefinition {
  number: number;
}

interface SourceList {
  update: (sources: NumberedSource[]) => void;
  reveal: (id: string) => boolean;
}

export interface CitationTarget {
  source: NumberedSource;
  reveal: SourceList['reveal'];
}

type CitationListener = (target: CitationTarget | undefined) => void;
type SourceRoot = Document | DocumentFragment;

const scopes = new WeakMap<SourceRoot, SourcesScope>();

export function connectSources(host: HTMLElement, list: SourceList): (() => void) | undefined {
  return scopeFor(host)?.registerList(host, list);
}

export function connectCitation(
  host: HTMLElement,
  update: CitationListener,
): (() => void) | undefined {
  return scopeFor(host)?.registerCitation(host, update);
}

export function sameSource(a: NumberedSource | undefined, b: NumberedSource | undefined): boolean {
  return (
    a?.id === b?.id &&
    a?.number === b?.number &&
    a?.href === b?.href &&
    a?.title === b?.title &&
    a?.snippet === b?.snippet &&
    a?.authored?.anchor === b?.authored?.anchor
  );
}

function scopeFor(host: HTMLElement): SourcesScope | undefined {
  const root = host.getRootNode() as SourceRoot;
  if (root.nodeType !== 9 && root.nodeType !== 11) {
    return undefined;
  }
  let scope = scopes.get(root);
  if (!scope) {
    scope = new SourcesScope(root);
    scopes.set(root, scope);
  }
  return scope;
}

function definitionFor(element: HTMLElement): SourceDefinition | undefined {
  const id = element.getAttribute('source-id') ?? element.id;
  const anchor = anchorChild(element);
  const label = anchor?.getAttribute('aria-label')?.trim();
  const title = label?.length
    ? label
    : (anchor?.textContent ?? element.getAttribute('title'))?.trim();
  const href =
    (Build.isBrowser ? anchor?.href : anchor?.getAttribute('href')) ?? element.getAttribute('href');
  const snippet = element.getAttribute('snippet') ?? '';
  const base = Build.isBrowser ? element.baseURI : element.ownerDocument.baseURI;
  const destination = href === null ? undefined : readSourceUrl(href, base);
  if (
    !id ||
    !title ||
    (href === null ? !snippet.trim() : destination === undefined) ||
    (anchor && element.hidden)
  ) {
    return undefined;
  }
  return {
    id,
    title,
    snippet,
    ...(destination && { href: Build.isBrowser ? destination.href : (href ?? destination.href) }),
    ...(destination &&
      (Build.isBrowser || /^([a-z]+:)?\/\//iu.test(href ?? '')) && {
        domain: destination.domain,
      }),
    ...(anchor ? { authored: { element, anchor } } : {}),
  };
}

function containsSources(node: Node): boolean {
  return (
    node instanceof Element &&
    (node.matches(SCOPE_ELEMENTS) || node.querySelector(SCOPE_ELEMENTS) !== null)
  );
}

function affectsSources(record: MutationRecord): boolean {
  const target = record.target instanceof Element ? record.target : record.target.parentElement;
  if (target?.closest(SOURCE)) return true;
  if (record.type === 'attributes') return target?.matches(SCOPE_ELEMENTS) === true;
  return [...record.addedNodes, ...record.removedNodes].some(containsSources);
}

/** One subscription and one ordering pass for all source lists in a tree. */
class SourcesScope {
  private readonly lists = new Map<HTMLElement, SourceList>();
  private readonly citations = new Map<HTMLElement, CitationListener>();
  private readonly serverDefinitions = new WeakMap<HTMLElement, SourceDefinition[]>();
  private readonly observer: MutationObserver;
  private pending = false;

  constructor(private readonly root: SourceRoot) {
    this.observer = new MutationObserver((records) => {
      if (records.some(affectsSources)) {
        this.scheduleUpdate();
      }
    });
    this.observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: [
        'id',
        'source-id',
        'ref',
        'data-ki-citation-ref',
        'href',
        'title',
        'snippet',
        'slot',
        'hidden',
        'aria-label',
      ],
    });
  }

  registerList(host: HTMLElement, list: SourceList): () => void {
    if (!Build.isBrowser) this.serverDefinitions.set(host, this.definitionsFor(host));
    return this.register(this.lists, host, list);
  }

  registerCitation(host: HTMLElement, update: CitationListener): () => void {
    return this.register(this.citations, host, update);
  }

  private register<T>(items: Map<HTMLElement, T>, host: HTMLElement, value: T): () => void {
    items.set(host, value);
    this.scheduleUpdate();
    return () => {
      items.delete(host);
      if (this.lists.size === 0 && this.citations.size === 0) {
        this.observer.disconnect();
        scopes.delete(this.root);
      } else {
        this.scheduleUpdate();
      }
    };
  }

  private scheduleUpdate(): void {
    if (!Build.isBrowser) {
      this.update();
      return;
    }
    if (this.pending) {
      return;
    }
    this.pending = true;
    queueMicrotask(() => {
      this.pending = false;
      if (this.lists.size || this.citations.size) {
        this.update();
      }
    });
  }

  private definitionsFor(host: HTMLElement): SourceDefinition[] {
    const group = referenceGroup(host);
    return Array.from(host.children).flatMap((child) => {
      const source =
        child instanceof HTMLElement &&
        child.localName === SOURCE &&
        referenceGroup(child) === group
          ? definitionFor(child)
          : undefined;
      return source ? [source] : [];
    });
  }

  private update(): void {
    const ownersByGroup = new Map<ReferenceGroup, Map<string, SourceList>>();
    const definitionsByList = new Map<SourceList, SourceDefinition[]>();
    for (const host of this.root.querySelectorAll<HTMLElement>(SOURCES)) {
      const list = this.lists.get(host);
      if (!list) {
        continue;
      }
      const group = referenceGroup(host);
      const ownerById = ownersByGroup.get(group) ?? new Map<string, SourceList>();
      ownersByGroup.set(group, ownerById);
      const definitions: SourceDefinition[] = [];
      // Scoped rendering can relocate a definition before another citation
      // registers. Keep its ownership and authored destination.
      const candidates = Build.isBrowser
        ? this.definitionsFor(host)
        : (this.serverDefinitions.get(host) ?? []);
      for (const source of candidates) {
        if (!ownerById.has(source.id)) {
          definitions.push(source);
          ownerById.set(source.id, list);
        }
      }
      definitionsByList.set(list, definitions);
    }

    const ownerOf = (citation: Element, id: string): SourceList | undefined =>
      ownersByGroup.get(referenceGroup(citation))?.get(id);

    const referencesByList = new Map<SourceList, string[]>();
    for (const citation of this.root.querySelectorAll(CITATION)) {
      const id = citationReference(citation);
      const list = id ? ownerOf(citation, id) : undefined;
      if (list && id) {
        const references = referencesByList.get(list) ?? [];
        references.push(id);
        referencesByList.set(list, references);
      }
    }

    const targetsByList = new Map<SourceList, Map<string, CitationTarget>>();
    for (const [list, definitions] of definitionsByList) {
      const sources = orderSources(definitions, referencesByList.get(list) ?? []).map(
        (source, index) => ({ ...source, number: index + 1 }),
      );
      list.update(sources);
      targetsByList.set(
        list,
        new Map(sources.map((source) => [source.id, { source, reveal: list.reveal }])),
      );
    }
    for (const [host, update] of this.citations) {
      const id = citationReference(host);
      const list = ownerOf(host, id);
      update(list ? targetsByList.get(list)?.get(id) : undefined);
    }
  }
}
