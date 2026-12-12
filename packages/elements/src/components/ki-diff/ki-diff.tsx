import '../../../icons/file.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { type DiffLine, diffLines, parsePatch, splitRows } from './line-diff';

export type KiDiffLayout = 'unified' | 'split';
const CONTEXT = 3;
const PAGE_SIZE = 200;

type Range = NonNullable<DiffLine['unresolved']>;
type SplitRow = ReturnType<typeof splitRows>[number];
interface Fold {
  kind: 'context';
  lines: DiffLine[];
  id: number;
}
interface Unresolved {
  kind: 'unresolved';
  range: Range;
}
type Section = { kind: 'lines'; lines: DiffLine[]; split: SplitRow[] } | Fold | Unresolved;
type Row = DiffLine | SplitRow | Fold | Unresolved;

function sections(lines: DiffLine[]): Section[] {
  const result: Section[] = [];
  let visible: DiffLine[] = [];
  let index = 0;
  const flush = (): void => {
    if (visible.length) result.push({ kind: 'lines', lines: visible, split: splitRows(visible) });
    visible = [];
  };
  while (index < lines.length) {
    const range = lines[index]?.unresolved;
    if (range) {
      flush();
      result.push({ kind: 'unresolved', range });
      index += 1;
      continue;
    }
    const start = index;
    while (lines[index]?.before !== undefined && lines[index]?.after !== undefined) index += 1;
    const run = index - start;
    if (run > CONTEXT * 2 + 1) {
      visible = visible.concat(lines.slice(start, start + CONTEXT));
      flush();
      result.push({
        kind: 'context',
        lines: lines.slice(start + CONTEXT, index - CONTEXT),
        id: start,
      });
      visible = lines.slice(index - CONTEXT, index);
    } else {
      visible = visible.concat(lines.slice(start, index));
    }
    const changeStart = index;
    while (
      index < lines.length &&
      !lines[index]?.unresolved &&
      (lines[index]?.before === undefined || lines[index]?.after === undefined)
    ) {
      index += 1;
    }
    if (index > changeStart) {
      visible = visible.concat(lines.slice(changeStart, index));
      flush();
    }
  }
  flush();
  return result;
}

/**
 * Review line changes in a unified table or paired old and new columns.
 *
 * @whenToUse review a proposed edit to one text file.
 * @whenNotToUse display an entire source file or edit it inline.
 * @part frame - The diff surface.
 * @part header - Filename, change totals and layout chooser.
 * @part scroll - The named table scroll region.
 * @part footer - Accept and Reject controls.
 */
@Component({
  tag: 'ki-diff',
  styleUrls: ['../../utils/preview-toggle.css', 'ki-diff.css'],
  shadow: true,
})
export class KiDiff {
  @Element() private readonly host!: HTMLElement;

  /** Original source text. Ignored when a patch is provided. */
  @Prop() old = '';

  /** Revised source text. Ignored when a patch is provided. */
  @Prop() new = '';

  /** An optional unified patch for a single file, including its hunk headers. */
  @Prop() patch?: string;

  /** File name displayed and reported with decisions. */
  @Prop() filename?: string;

  /** Current table layout. Can be changed through the built-in layout chooser. */
  @Prop({ mutable: true }) layout: KiDiffLayout = 'unified';

  /** Offer Accept and Reject decisions for the host to handle. */
  @Prop() actions = false;

  /** Accessible name of the change table and scroll region. */
  @Prop() label = 'Changes';

  /** Accessible name of the layout chooser. */
  @Prop() layoutLabel = 'Layout';

  /** Label of the unified option. */
  @Prop() unifiedLabel = 'Unified';

  /** Label of the split option. */
  @Prop() splitLabel = 'Split';

  /** Label for the original line-number column. */
  @Prop() oldLineLabel = 'Old line';

  /** Label for the revised line-number column. */
  @Prop() newLineLabel = 'New line';

  /** Label for a column containing change markers. */
  @Prop() changeLabel = 'Change';

  /** Label for a column containing source. */
  @Prop() sourceLabel = 'Source';

  /** Accessible label of an addition marker. */
  @Prop() addedLabel = 'Added';

  /** Accessible label of a removal marker. */
  @Prop() removedLabel = 'Removed';

  /** Label for revealing an unchanged block. */
  @Prop() showContextLabel = 'Show unchanged lines';

  /** Label for folding an unchanged block again. */
  @Prop() hideContextLabel = 'Hide unchanged lines';

  /** Label for the next page of rows. */
  @Prop() moreLabel = 'Show more';

  /** Label for the previous page of rows. */
  @Prop() previousLabel = 'Previous rows';

  /** Message before the old and new ranges of a comparison that exceeded the work budget. */
  @Prop() unresolvedLabel = 'Unresolved lines';

  /** Message when the patch cannot be read. */
  @Prop() invalidPatchLabel = 'Invalid unified patch';

  /** Message when neither source contains a line. */
  @Prop() emptyLabel = 'No lines';

  /** Label of the acceptance action. */
  @Prop() acceptLabel = 'Accept';

  /** Label of the rejection action. */
  @Prop() rejectLabel = 'Reject';

  /** Emitted when a reader accepts the proposed changes. */
  @Event({ eventName: 'ki-accept', bubbles: true, composed: true, cancelable: false })
  kiAccept!: EventEmitter<{ filename?: string }>;

  /** Emitted when a reader rejects the proposed changes. */
  @Event({ eventName: 'ki-reject', bubbles: true, composed: true, cancelable: false })
  kiReject!: EventEmitter<{ filename?: string }>;

  @State() private content: Section[] | undefined;
  @State() private opened = new Set<number>();
  @State() private page = 0;
  private reviewable = false;
  private scroll: HTMLDivElement | undefined;
  private added = 0;
  private removed = 0;

  componentWillLoad(): void {
    this.updateDiff();
  }

  @Watch('old')
  @Watch('new')
  @Watch('patch')
  protected updateDiff(): void {
    const lines = this.patch === undefined ? diffLines(this.old, this.new) : parsePatch(this.patch);
    this.added = 0;
    this.removed = 0;
    for (const line of lines ?? []) {
      if (line.unresolved) continue;
      if (line.before === undefined) this.added += 1;
      else if (line.after === undefined) this.removed += 1;
    }
    this.reviewable = Boolean(
      lines && (this.added || this.removed) && !lines.some((line) => line.unresolved),
    );
    this.content = lines && sections(lines);
    this.page = 0;
    this.opened = new Set();
  }

  @Watch('layout')
  protected resetPage(): void {
    this.page = 0;
  }

  private renderMark(line?: DiffLine) {
    const change =
      line?.before === undefined && line
        ? 'added'
        : line?.after === undefined && line
          ? 'removed'
          : undefined;
    return (
      <td class="mark" data-change={change}>
        {change && <span aria-hidden="true">{change === 'added' ? '+' : '-'}</span>}
        {change && (
          <span class="sr">
            {change === 'added'
              ? this.text('addedLabel', this.addedLabel)
              : this.text('removedLabel', this.removedLabel)}
          </span>
        )}
      </td>
    );
  }

  private renderUnified(line: DiffLine) {
    return (
      <tr class={line.before === undefined ? 'added' : line.after === undefined ? 'removed' : ''}>
        <td class="number">{line.before}</td>
        <td class="number">{line.after}</td>
        {this.renderMark(line)}
        <td class="source" dir="ltr">
          {line.text}
        </td>
      </tr>
    );
  }

  private renderSplit(lines: [DiffLine | undefined, DiffLine | undefined]) {
    const [before, after] = lines;
    return (
      <tr>
        <td
          class="number"
          data-change={before && before.after === undefined ? 'removed' : undefined}
        >
          {before?.before}
        </td>
        {this.renderMark(before)}
        <td
          class="source"
          dir="ltr"
          data-change={before && before.after === undefined ? 'removed' : undefined}
        >
          {before?.text}
        </td>
        <td
          class="number split-edge"
          data-change={after && after.before === undefined ? 'added' : undefined}
        >
          {after?.after}
        </td>
        {this.renderMark(after)}
        <td
          class="source"
          dir="ltr"
          data-change={after && after.before === undefined ? 'added' : undefined}
        >
          {after?.text}
        </td>
      </tr>
    );
  }

  private *rows(split: boolean): Generator<Row> {
    for (const section of this.content ?? []) {
      if (section.kind === 'lines') {
        yield* split ? section.split : section.lines;
      } else {
        yield section;
        if (section.kind === 'context' && this.opened.has(section.id)) {
          for (const line of section.lines) yield split ? [line, line] : line;
        }
      }
    }
  }

  private renderRow(row: Row, split: boolean) {
    if (Array.isArray(row)) return this.renderSplit(row);
    if (!('kind' in row)) return this.renderUnified(row);
    const columns = split ? 6 : 4;
    if (row.kind === 'unresolved') {
      return (
        <tr>
          <td class="context" colSpan={columns}>
            {this.text('unresolvedLabel', this.unresolvedLabel)}:{' '}
            {this.text('oldLineLabel', this.oldLineLabel)} {row.range.before.join('–')} ·{' '}
            {this.text('newLineLabel', this.newLineLabel)} {row.range.after.join('–')}
          </td>
        </tr>
      );
    }
    const { id, lines } = row;
    const open = this.opened.has(id);
    return (
      <tr key={`context-${String(id)}`}>
        <td class="context" colSpan={columns}>
          <ki-button
            size="xs"
            variant="quaternary"
            type="button"
            onClick={() => {
              const next = new Set(this.opened);
              if (open) next.delete(id);
              else next.add(id);
              this.opened = next;
            }}
          >
            {open
              ? this.text('hideContextLabel', this.hideContextLabel)
              : this.text('showContextLabel', this.showContextLabel)}{' '}
            ({lines.length})
          </ki-button>
        </td>
      </tr>
    );
  }

  private goToPage(page: number): void {
    this.page = page;
    if (this.scroll) {
      this.scroll.scrollTop = 0;
      this.scroll.focus();
    }
  }

  private unwatchLocale: (() => void) | undefined;
  // Set at the start of each render, for the row helpers it calls.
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
    this.text = localizer(this.host, 'ki-diff');
    const split = this.layout === 'split';
    const rows: Row[] = [];
    let index = 0;
    for (const row of this.rows(split)) {
      if (index++ < this.page * PAGE_SIZE) continue;
      rows.push(row);
      if (rows.length > PAGE_SIZE) break;
    }
    const more = rows.length > PAGE_SIZE;
    const name = [this.text('label', this.label), this.filename].filter(Boolean).join(' · ');
    const headings = split
      ? [
          this.text('oldLineLabel', this.oldLineLabel),
          this.text('changeLabel', this.changeLabel),
          this.text('sourceLabel', this.sourceLabel),
          this.text('newLineLabel', this.newLineLabel),
          this.text('changeLabel', this.changeLabel),
          this.text('sourceLabel', this.sourceLabel),
        ]
      : [
          this.text('oldLineLabel', this.oldLineLabel),
          this.text('newLineLabel', this.newLineLabel),
          this.text('changeLabel', this.changeLabel),
          this.text('sourceLabel', this.sourceLabel),
        ];
    // The native scrollable region must be reachable by keyboard.
    const focusability = { tabindex: '0' };
    return (
      <section part="frame">
        <div part="header">
          <ki-icon name="file" />
          <bdi>{this.filename ?? this.text('label', this.label)}</bdi>
          <span class="total added-total">
            <span class="sr">{this.text('addedLabel', this.addedLabel)} </span>
            <span aria-hidden="true">+</span>
            {this.added}
          </span>
          <span class="total removed-total">
            <span class="sr">{this.text('removedLabel', this.removedLabel)} </span>
            <span aria-hidden="true">-</span>
            {this.removed}
          </span>
          <ki-segmented-control
            size="xs"
            label={this.text('layoutLabel', this.layoutLabel)}
            value={split ? 'split' : 'unified'}
            onKi-change={(event) => {
              event.stopPropagation();
              this.layout = event.detail.value === 'split' ? 'split' : 'unified';
            }}
          >
            <ki-segment value="unified">{this.text('unifiedLabel', this.unifiedLabel)}</ki-segment>
            <ki-segment value="split">{this.text('splitLabel', this.splitLabel)}</ki-segment>
          </ki-segmented-control>
        </div>
        {this.content?.length ? (
          <div
            part="scroll"
            role="region"
            aria-label={name}
            {...focusability}
            ref={(scroll) => {
              this.scroll = scroll;
            }}
          >
            <table>
              <caption class="sr">{name}</caption>
              <thead>
                <tr>
                  {headings.map((label) => (
                    <th scope="col">
                      <span class="sr">{label}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>{rows.slice(0, PAGE_SIZE).map((row) => this.renderRow(row, split))}</tbody>
            </table>
          </div>
        ) : (
          <p>
            {this.content
              ? this.text('emptyLabel', this.emptyLabel)
              : this.text('invalidPatchLabel', this.invalidPatchLabel)}
          </p>
        )}
        {(this.actions || this.page > 0 || more) && (
          <div part="footer">
            {this.page > 0 && (
              <ki-button
                size="sm"
                variant="quaternary"
                type="button"
                onClick={() => {
                  this.goToPage(this.page - 1);
                }}
              >
                {this.text('previousLabel', this.previousLabel)}
              </ki-button>
            )}
            {more && (
              <ki-button
                size="sm"
                variant="quaternary"
                type="button"
                onClick={() => {
                  this.goToPage(this.page + 1);
                }}
              >
                {this.text('moreLabel', this.moreLabel)}
              </ki-button>
            )}
            {this.actions && [
              <ki-button
                size="sm"
                variant="quaternary"
                type="button"
                onClick={() =>
                  this.kiReject.emit(this.filename === undefined ? {} : { filename: this.filename })
                }
              >
                {this.text('rejectLabel', this.rejectLabel)}
                {this.filename && <span class="sr"> {this.filename}</span>}
              </ki-button>,
              <ki-button
                size="sm"
                variant="primary"
                type="button"
                disabled={!this.reviewable}
                onClick={() => {
                  if (this.reviewable) {
                    this.kiAccept.emit(
                      this.filename === undefined ? {} : { filename: this.filename },
                    );
                  }
                }}
              >
                {this.text('acceptLabel', this.acceptLabel)}
                {this.filename && <span class="sr"> {this.filename}</span>}
              </ki-button>,
            ]}
          </div>
        )}
      </section>
    );
  }
}
