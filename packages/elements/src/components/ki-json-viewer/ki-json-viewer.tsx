/* eslint-disable jsx-a11y/no-redundant-roles -- WebKit drops list semantics when list-style is none. */
import '../../../icons/chevron-right.js';
import '../../../icons/route.js';
import { Component, Element, Prop, State, Watch, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { childPointer, parseJson } from './json-value';

const PAGE_SIZE = 25;
const STRING_PAGE = 240;
const INITIAL_BRANCH_LIMIT = 40;

function collection(value: unknown): value is Record<string, unknown> | unknown[] {
  return value !== null && typeof value === 'object';
}

/**
 * Inspect a JSON value with foldable branches, syntax colors and clipboard controls.
 *
 * @whenToUse inspect nested tool results or API responses.
 * @whenNotToUse display editable source or compare records in a table.
 * @part frame - The viewer surface.
 * @part header - Title and whole-value copy control.
 * @part row - A value and its disclosure and clipboard controls.
 */
@Component({ tag: 'ki-json-viewer', styleUrl: 'ki-json-viewer.css', shadow: true })
export class KiJsonViewer {
  @Element() private readonly host!: HTMLElement;

  /** A JSON value provided in JavaScript. Takes precedence over serialized input. */
  @Prop({ attribute: null }) value?: unknown;

  /**
   * Serialized JSON input. Authored HTML may alternatively contain script[type="application/json"].
   * @catalogRequired
   */
  @Prop() json?: string;

  /** Initially expanded levels, starting at the root. */
  @Prop() expand = 1;

  /** Visible header and accessible viewer name. */
  @Prop() label = 'JSON';

  /** Offer whole-value and per-member clipboard controls. */
  @Prop() copyable = true;

  /** Name for the root disclosure. */
  @Prop() rootLabel = 'Root';

  /** Name for the whole-value and per-member copy controls. */
  @Prop() copyLabel = 'Copy value';

  /** Name for the JSON Pointer copy controls. */
  @Prop() copyPathLabel = 'Copy path';

  /** Label for progressive disclosure of a large value. */
  @Prop() moreLabel = 'Show more';

  /** Message for invalid or missing JSON. */
  @Prop() invalidLabel = 'No valid JSON';

  /** Clipboard success announcement. */
  @Prop() copiedLabel = 'Copied';

  /** Clipboard failure announcement. */
  @Prop() copyErrorLabel = "Couldn't copy";

  @State() private data: unknown;
  @State() private disclosures = new Map<string, boolean>();
  @State() private pages = new Map<string, number>();
  private initial = new Set<string>();
  private serialized = new WeakMap<object, string | undefined>();

  componentWillLoad(): void {
    this.readValue();
  }

  @Watch('value')
  @Watch('json')
  protected readValue(): void {
    const script = Array.from(this.host.children).find((child) =>
      child.matches('script[type="application/json"]'),
    );
    this.data =
      this.value !== undefined ? this.value : parseJson(this.json ?? script?.textContent ?? '');
    this.serialized = new WeakMap();
    this.pages = new Map();
    this.resetExpansion();
  }

  @Watch('expand')
  protected resetExpansion(): void {
    this.disclosures = new Map();
    this.initial = new Set();
    if (!collection(this.data) || !(this.expand > 0)) return;

    const queue = [{ value: this.data, path: '', level: 0 }];
    for (const node of queue) {
      this.initial.add(node.path);
      if (node.level + 1 >= this.expand) continue;
      for (const key of Object.keys(node.value).slice(0, PAGE_SIZE)) {
        const value = (node.value as Record<string, unknown>)[key];
        if (queue.length < INITIAL_BRANCH_LIMIT && collection(value)) {
          queue.push({ value, path: childPointer(node.path, key), level: node.level + 1 });
        }
      }
    }
  }

  private copyValue(value: unknown): string | undefined {
    if (collection(value) && this.serialized.has(value)) return this.serialized.get(value);
    let source: string | undefined;
    try {
      source = JSON.stringify(value, null, 2);
    } catch {
      source = undefined;
    }
    if (collection(value)) this.serialized.set(value, source);
    return source;
  }

  private copy(source: string | undefined, label: string, iconName?: string) {
    return source === undefined ? null : (
      <ki-copy-button
        size="xs"
        value={source}
        label={label}
        {...(iconName === undefined ? {} : { iconName })}
        copiedLabel={this.text('copiedLabel', this.copiedLabel)}
        copyErrorLabel={this.text('copyErrorLabel', this.copyErrorLabel)}
      />
    );
  }

  private more(path: string, page: number) {
    return (
      <ki-button
        size="xs"
        variant="quaternary"
        onClick={() => {
          this.pages = new Map(this.pages).set(path, page + 1);
        }}
      >
        {this.text('moreLabel', this.moreLabel)}
      </ki-button>
    );
  }

  private renderValue(value: unknown, path: string, name?: string) {
    const branch = collection(value);
    const open = branch && (this.disclosures.get(path) ?? this.initial.has(path));
    const page = this.pages.get(path) ?? 1;
    const keys = branch ? Object.keys(value) : [];
    const size = PAGE_SIZE * page;
    const scalar = branch
      ? ''
      : (this.copyValue(value) ?? this.text('invalidLabel', this.invalidLabel));
    const clipped = typeof value === 'string' && scalar.length > STRING_PAGE * page;
    return (
      <li key={path}>
        <div part="row">
          {branch && (
            <button
              type="button"
              class="disclosure"
              aria-expanded={String(open)}
              aria-label={
                name === undefined
                  ? this.text('rootLabel', this.rootLabel)
                  : name.trim() || JSON.stringify(name)
              }
              onClick={() => {
                this.disclosures = new Map(this.disclosures).set(path, !open);
              }}
            >
              <ki-icon name="chevron-right" />
            </button>
          )}
          {name !== undefined && <bdi class="key">{JSON.stringify(name)}:</bdi>}
          {branch ? (
            <span class="summary">
              {Array.isArray(value) ? `[${String(value.length)}]` : `{${String(keys.length)}}`}
            </span>
          ) : (
            <bdi
              class={
                typeof value === 'string'
                  ? 'string'
                  : typeof value === 'number'
                    ? 'number'
                    : 'keyword'
              }
            >
              {clipped ? `${scalar.slice(0, STRING_PAGE * page)}…` : scalar}
            </bdi>
          )}
          {clipped && this.more(path, page)}
          {this.copyable && path !== '' && (
            <span class="clipboard">
              {this.copy(
                path,
                `${this.text('copyPathLabel', this.copyPathLabel)} ${path}`,
                'route',
              )}
              {this.copy(
                this.copyValue(value),
                `${this.text('copyLabel', this.copyLabel)} ${path}`,
              )}
            </span>
          )}
        </div>
        {open && (
          <ul role="list">
            {keys
              .slice(0, size)
              .map((key) =>
                this.renderValue(
                  (value as Record<string, unknown>)[key],
                  childPointer(path, key),
                  key,
                ),
              )}
            {keys.length > size && <li>{this.more(path, page)}</li>}
          </ul>
        )}
      </li>
    );
  }

  private unwatchLocale: (() => void) | undefined;
  // Set at the start of each render, for the node helpers it calls.
  private text: ReturnType<typeof localizer> = (_key, value) => value;

  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    this.text = localizer(this.host, 'ki-json-viewer');
    return (
      <section part="frame" aria-label={this.text('label', this.label)}>
        <div part="header">
          <span>{this.text('label', this.label)}</span>
          {this.copyable &&
            this.copy(this.copyValue(this.data), this.text('copyLabel', this.copyLabel))}
        </div>
        {this.data === undefined ? (
          <p>{this.text('invalidLabel', this.invalidLabel)}</p>
        ) : (
          <ul role="list">{this.renderValue(this.data, '')}</ul>
        )}
      </section>
    );
  }
}
