import { Component, Element, Event, type EventEmitter, h, Prop, State } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';

import '../../../icons/chevron-right.js';
import { isAnchorChild, observeAnchorChildren } from '../../utils/anchor-child';
import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import {
  nonnegativeInteger,
  pageItems,
  paginationGap,
  paginationState,
} from './ki-pagination.model';
import { pageHref } from './ki-pagination.url';

const ANCHOR_SLOTS = ['', 'previous', 'next'];

/**
 * Controls for moving among pages of results or appending the next batch.
 *
 * @whenToUse paged tables, search results or long lists. Use compact for
 * a previous/next stepper and load-more to append results in place.
 * @whenNotToUse short lists that fit in one view or the steps of a task.
 * For static pages, search engines and agents, supply direct anchors, for
 * example `<a href="?page=2" aria-current="page">2</a>`. Set href, labels
 * and any current-page state on the links themselves. The authored links
 * wrap in place and navigate without a page-change event.
 * @catalogAction ki-page-change
 *
 * @slot - Direct numbered page links in reading order.
 * @slot previous - Optional direct link to the previous page.
 * @slot next - Optional direct link to the next page.
 *
 * @part navigation - Named navigation landmark.
 * @part list - Ordered list of pages in the numbered variant.
 * @part page - Numbered button or link.
 * @part gap - Decorative marker for omitted pages.
 * @part previous - Previous-page control.
 * @part next - Next-page control.
 * @part compact - Current page and page count in the stepper.
 * @part load-more - Button that requests another batch, absent once all are shown.
 * @part status - Polite result-count announcement.
 */
// The shadow root keeps the navigation and its names together.
@Component({
  tag: 'ki-pagination',
  styleUrl: 'ki-pagination.css',
  shadow: true,
})
export class KiPagination {
  @Element() private readonly host!: HTMLElement;

  /**
   * Current 1-based page. Update it when the requested results are ready.
   * @default 1
   * @minimum 1
   */
  @Prop() page = 1;

  /** Total number of result pages. Omit it until a page count is available. @minimum 0 */
  @Prop() pages?: number;

  /**
   * Numbered pages, a previous/next stepper, or a button to append results.
   * Numbered pages switch to the stepper below 480 CSS pixels of available width.
   * @default 'pages'
   */
  @Prop() variant: 'pages' | 'compact' | 'load-more' = 'pages';

  /**
   * Number of pages to display on each side of the current page.
   * @default 1
   * @minimum 0
   * @maximum 10
   */
  @Prop() siblings = 1;

  /**
   * Number of pages to display at each end of the numbered list.
   * @default 1
   * @minimum 0
   * @maximum 10
   */
  @Prop() boundaries = 1;

  /** Displayed result count in load-more mode. Update it after appending results. @minimum 0 */
  @Prop() shown?: number;

  /** Total result count in load-more mode. Required with shown for the count. @minimum 0 */
  @Prop() total?: number;

  /** Accessible name of the navigation landmark. Distinguish multiple result sets. */
  @Prop() label = 'Pagination';

  /**
   * Relative or HTTP(S) URL template for native navigation. Place {page} in
   * the path, query or fragment, for example "?page={page}".
   * The generated controls link after registration. Authored direct links
   * take precedence over the template and all generated controls.
   * @format url
   */
  @Prop() hrefTemplate?: string;

  /** Localized accessible name of the control that requests the previous page. */
  @Prop() previousLabel = 'Previous page';

  /** Localized accessible name of the control that requests the next page. */
  @Prop() nextLabel = 'Next page';

  /** Localized accessible name template for numbered controls. Include {page}. */
  @Prop() pageLabel = 'Page {page}';

  /** Localized stepper label template. Include {page} and {pages}. */
  @Prop() compactLabel = 'Page {page} of {pages}';

  /** Localized visible label for the button that appends results. */
  @Prop() loadMoreLabel = 'Load more';

  /** Localized polite count template. Include {shown} and {total}. */
  @Prop() statusLabel = 'Showing {shown} of {total} results';

  /**
   * Requests a different page. Update results and move focus to their heading
   * when they are ready. Cancelling the event also cancels a plain link click.
   */
  @Event({ eventName: 'ki-page-change', cancelable: true }) pageChange!: EventEmitter<{
    page: number;
  }>;

  /** Requests another batch. Append results in place and update shown. */
  @Event({ eventName: 'ki-load-more', cancelable: false }) loadMore!: EventEmitter<void>;

  @State() private authored = false;

  private observer?: MutationObserver;
  private handOver = false;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.observer = observeAnchorChildren(this.host, () => {
      this.authored = Array.from(this.host.children).some((child) =>
        isAnchorChild(child, ANCHOR_SLOTS),
      );
    });
  }

  /** The button leaves with the last batch: its focus goes to the count. */
  componentWillRender(): void {
    const focused = this.host.shadowRoot?.activeElement;
    const { shown, total } = this;
    this.handOver =
      focused?.getAttribute('part') === 'load-more' &&
      (nonnegativeInteger(shown) ?? 0) >= (nonnegativeInteger(total) ?? Infinity);
  }

  componentDidRender(): void {
    if (!this.handOver) return;
    this.handOver = false;
    this.host.shadowRoot?.querySelector<HTMLElement>('[part="status"]')?.focus();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
  }

  #requestPage(event: MouseEvent, page: number): void {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    if (this.pageChange.emit({ page }).defaultPrevented) event.preventDefault();
  }

  #renderNative(
    part: 'page' | 'previous' | 'next',
    page: number,
    label: string,
    href: string | undefined,
    current = false,
  ) {
    const Control = href === undefined ? 'button' : 'a';
    return (
      <Control
        {...(href === undefined
          ? {
              type: 'button',
              onKeyDown: startKeyboardPress,
              onKeyUp: releaseKeyboardPress,
              onBlur: endKeyboardPress,
            }
          : { href })}
        aria-current={current ? 'page' : undefined}
        aria-label={label}
        class="item"
        part={part}
        tabIndex={0}
        onClick={(event) => {
          if (!current) this.#requestPage(event, page);
        }}
      >
        {part === 'page' ? page : <ki-icon name="chevron-right" />}
      </Control>
    );
  }

  #renderDirection(
    direction: 'previous' | 'next',
    page: number,
    pages: number,
    compact: boolean,
    text: ReturnType<typeof localizer>,
  ) {
    const previous = direction === 'previous';
    const target = page + (previous ? -1 : 1);
    const disabled = target < 1 || target > pages;
    const label = previous
      ? text('previousLabel', this.previousLabel)
      : text('nextLabel', this.nextLabel);
    const href = disabled ? undefined : pageHref(this.hrefTemplate, target, this.host.baseURI);

    if (href !== undefined) {
      return this.#renderNative(direction, target, label, href);
    }
    return (
      <ki-icon-button
        part={direction}
        variant={compact ? 'secondary' : 'ghost'}
        label={label}
        disabled={disabled}
        onClick={(event) => {
          if (!disabled) this.#requestPage(event, target);
        }}
      >
        <ki-icon name="chevron-right" />
      </ki-icon-button>
    );
  }

  #renderMore(text: ReturnType<typeof localizer>) {
    const shown = nonnegativeInteger(this.shown);
    const total = nonnegativeInteger(this.total);
    const known = shown !== undefined && total !== undefined;
    const complete = known && shown >= total;
    const status = known
      ? (total === 1 && this.statusLabel === 'Showing {shown} of {total} results'
          ? text('statusLabelOne', 'Showing {shown} of {total} result')
          : text('statusLabel', this.statusLabel)
        )
          .replaceAll('{shown}', String(Math.min(shown, total)))
          .replaceAll('{total}', String(total))
      : '';
    return (
      <div class="more">
        {!complete && (
          <ki-button
            key="load-more"
            part="load-more"
            role="group"
            type="button"
            onClick={() => {
              this.loadMore.emit();
            }}
          >
            {text('loadMoreLabel', this.loadMoreLabel)}
          </ki-button>
        )}
        <span
          key="status"
          part="status"
          role="status"
          aria-live="polite"
          {...(complete ? { tabIndex: -1 } : {})}
        >
          {status}
        </span>
      </div>
    );
  }

  #renderPaged(
    page: number,
    pages: number,
    layout: 'wide' | 'compact' | 'compact narrow',
    text: ReturnType<typeof localizer>,
  ) {
    const compact = layout !== 'wide';
    return (
      <div class={layout}>
        {this.#renderDirection('previous', page, pages, compact, text)}
        {compact ? (
          <span part="compact" aria-current="page">
            {text('compactLabel', this.compactLabel)
              .replaceAll('{page}', String(page))
              .replaceAll('{pages}', String(pages))}
          </span>
        ) : (
          <ol part="list">
            {pageItems(page, pages, this.siblings, this.boundaries).map((item, index) =>
              item === 'gap' ? (
                <li key={`gap-${String(index)}`} part="gap" aria-hidden="true">
                  {paginationGap}
                </li>
              ) : (
                <li key={item}>
                  {this.#renderNative(
                    'page',
                    item,
                    text('pageLabel', this.pageLabel).replaceAll('{page}', String(item)),
                    pageHref(this.hrefTemplate, item, this.host.baseURI),
                    item === page,
                  )}
                </li>
              ),
            )}
          </ol>
        )}
        {this.#renderDirection('next', page, pages, compact, text)}
      </div>
    );
  }

  render() {
    const text = localizer(this.host, 'ki-pagination');
    if (this.authored) {
      return (
        <nav part="navigation" aria-label={text('label', this.label)}>
          <div part="list" class={{ compact: this.variant === 'compact' }}>
            <slot name="previous" />
            <slot />
            <slot name="next" />
          </div>
        </nav>
      );
    }
    const { page, pages } = paginationState(this.page, this.pages);
    const more = this.variant === 'load-more';
    if (!more && !pages) return null;
    return (
      <nav part="navigation" aria-label={text('label', this.label)}>
        {more
          ? this.#renderMore(text)
          : [
              this.variant !== 'compact' && this.#renderPaged(page, pages, 'wide', text),
              this.#renderPaged(
                page,
                pages,
                this.variant === 'compact' ? 'compact' : 'compact narrow',
                text,
              ),
            ]}
      </nav>
    );
  }
}
