import { Build, Component, Element, Prop, State, Watch, h } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';

import { consumeRepeatedEnter } from '../../utils/keyboard-intent';
import { endKeyboardPress, KEYBOARD_PRESSED_ATTRIBUTE } from '../../utils/keyboard-press';
import { headingSelector } from './heading-selector';

interface Entry {
  heading: HTMLElement;
  id: string;
  name: string;
  level: number;
}

let nextHeadingId = 0;

function composedParent(element: HTMLElement): HTMLElement | null {
  if (element.assignedSlot) return element.assignedSlot;
  if (element.parentElement) return element.parentElement;
  const root = element.getRootNode();
  return root instanceof ShadowRoot && root.host instanceof HTMLElement ? root.host : null;
}

function scrollViewport(target: HTMLElement | undefined): HTMLElement | undefined {
  const page = target?.ownerDocument.scrollingElement;
  for (
    let ancestor = target;
    ancestor && ancestor !== page;
    ancestor = composedParent(ancestor) ?? undefined
  ) {
    if (
      ancestor.scrollHeight > ancestor.clientHeight &&
      /^(auto|scroll|overlay)$/u.test(getComputedStyle(ancestor).overflowY)
    )
      return ancestor;
  }
  return undefined;
}

/**
 * Builds section navigation and follows the current section as the reader scrolls.
 *
 * @whenToUse help readers jump through a report, guide or long article.
 * @whenNotToUse navigate between pages or between the steps of a task.
 * @slot - Optional authored navigation for script-free pages or missing targets.
 * @part navigation - The generated navigation landmark.
 * @part caption - The visible name of the navigation.
 * @part list - The list of section links.
 * @part link - A section link.
 */
@Component({ tag: 'ki-toc', styleUrl: 'ki-toc.css', shadow: true })
export class KiToc {
  @Element() private readonly host!: HTMLElement;

  /** ID of the content region in the same document or shadow root. */
  @Prop({ attribute: 'for' }) htmlFor = '';

  /** A heading level or an inclusive range, such as 2-3. */
  @Prop() levels = '2-3';

  /** Visible caption and accessible name of the navigation. */
  @Prop() label = 'On this page';

  @State() private entries: Entry[] = [];
  @State() private current: string | undefined;
  private root?: Document | ShadowRoot;
  private target: HTMLElement | undefined;
  private viewport: HTMLElement | undefined;
  private rootObserver?: MutationObserver;
  private contentObserver?: MutationObserver;
  private resizeObserver?: ResizeObserver;
  private frame = 0;

  private unwatchLocale: (() => void) | undefined;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    this.root = this.host.getRootNode() as Document | ShadowRoot;
    if (Build.isBrowser) {
      this.rootObserver = new MutationObserver(this.connectTarget);
      this.rootObserver.observe(this.root, {
        childList: true,
        subtree: true,
        attributeFilter: ['id'],
      });
      window.addEventListener('scroll', this.scheduleCurrent, { passive: true });
      window.addEventListener('resize', this.scheduleCurrent);
    }
    this.connectTarget();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.rootObserver?.disconnect();
    this.contentObserver?.disconnect();
    this.resizeObserver?.disconnect();
    this.observeViewport(undefined);
    window.removeEventListener('scroll', this.scheduleCurrent);
    window.removeEventListener('resize', this.scheduleCurrent);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.target = undefined;
  }

  @Watch('htmlFor')
  protected updateTarget(): void {
    this.connectTarget();
  }

  @Watch('levels')
  protected updateLevels(): void {
    this.collectEntries();
  }

  private readonly connectTarget = (): void => {
    const target = this.htmlFor
      ? (this.root?.getElementById(this.htmlFor) ?? undefined)
      : undefined;
    if (target === this.target) {
      this.scheduleCurrent();
      return;
    }
    this.observeViewport(undefined);
    this.contentObserver?.disconnect();
    this.resizeObserver?.disconnect();
    this.target = target;

    if (Build.isBrowser && target) {
      this.contentObserver ??= new MutationObserver(this.collectEntries);
      this.contentObserver.observe(target, {
        subtree: true,
        childList: true,
        characterData: true,
        attributeFilter: ['id', 'hidden'],
      });
      this.resizeObserver ??= new ResizeObserver(this.scheduleCurrent);
      this.resizeObserver.observe(target);
    }
    this.collectEntries();
  };

  private readonly collectEntries = (): void => {
    const entries: Entry[] = [];
    for (const heading of this.target?.querySelectorAll<HTMLElement>(
      headingSelector(this.levels),
    ) ?? []) {
      const name = heading.innerText.trim().replace(/\s+/gu, ' ');
      if (!name || heading.closest('[hidden]')) continue;
      if (heading.id && this.root?.getElementById(heading.id) !== heading) continue;
      if (!heading.id) {
        let id: string;
        do {
          id = `ki-toc-section-${String(++nextHeadingId)}`;
        } while (this.root?.getElementById(id));
        heading.id = id;
      }
      entries.push({ heading, id: heading.id, name, level: Number(heading.localName.slice(1)) });
    }
    this.entries = entries;
    this.updateCurrent();
  };

  private readonly scheduleCurrent = (): void => {
    if (!Build.isBrowser || this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.updateCurrent();
    });
  };

  private observeViewport(viewport: HTMLElement | undefined): void {
    if (viewport === this.viewport) return;
    this.viewport?.removeEventListener('scroll', this.scheduleCurrent);
    if (this.viewport && this.viewport !== this.target)
      this.resizeObserver?.unobserve(this.viewport);
    this.viewport = viewport;
    viewport?.addEventListener('scroll', this.scheduleCurrent, { passive: true });
    if (viewport && viewport !== this.target) this.resizeObserver?.observe(viewport);
  }

  private updateCurrent(): void {
    if (!Build.isBrowser) return;
    const viewport = scrollViewport(this.target);
    this.observeViewport(viewport);
    const scroller = viewport ?? this.host.ownerDocument.scrollingElement;
    const top = viewport
      ? Math.max(0, viewport.getBoundingClientRect().top + viewport.clientTop)
      : 0;
    const entries = this.entries.filter(({ heading }) => heading.getClientRects().length > 0);
    if (
      scroller &&
      scroller.scrollHeight > scroller.clientHeight &&
      scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
    ) {
      this.current = entries.at(-1)?.id;
      return;
    }
    let current = entries[0];
    for (const entry of entries) {
      if (entry.heading.getBoundingClientRect().top > top + 40) break;
      current = entry;
    }
    this.current = current?.id;
  }

  private jump(event: MouseEvent, entry: Entry, href: string): void {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    const { heading } = entry;
    const temporaryTabIndex = !heading.hasAttribute('tabindex');
    if (temporaryTabIndex) heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    if (temporaryTabIndex) {
      const restoreTabIndex = () => {
        if (heading.getAttribute('tabindex') === '-1') heading.removeAttribute('tabindex');
      };
      if (heading.matches(':focus'))
        heading.addEventListener('blur', restoreTabIndex, { once: true });
      else restoreTabIndex();
    }
    heading.scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    this.current = entry.id;
    if (this.root instanceof Document && window.location.hash !== href) {
      window.history.pushState(null, '', new URL(href, window.location.href));
    }
  }

  render() {
    const text = localizer(this.host, 'ki-toc');
    if (!this.entries.length) return <slot />;
    const firstLevel = Math.min(...this.entries.map(({ level }) => level));
    return (
      <nav part="navigation" aria-labelledby="caption">
        <p part="caption" id="caption">
          {text('label', this.label)}
        </p>
        {/* eslint-disable-next-line jsx-a11y/no-redundant-roles -- WebKit can omit list semantics with list-style none. */}
        <ol part="list" role="list">
          {this.entries.map((entry) => {
            const href = `#${encodeURIComponent(entry.id)}`;
            return (
              <li key={entry.id} style={{ '--_indent': String(entry.level - firstLevel) }}>
                <a
                  part="link"
                  href={new URL(href, this.host.ownerDocument.URL).href}
                  aria-current={entry.id === this.current ? 'location' : undefined}
                  onKeyDown={(event) => {
                    if (consumeRepeatedEnter(event)) return;
                    if (event.key === 'Enter' && event.currentTarget instanceof HTMLElement) {
                      event.currentTarget.setAttribute(KEYBOARD_PRESSED_ATTRIBUTE, '');
                    }
                  }}
                  onKeyUp={endKeyboardPress}
                  onBlur={endKeyboardPress}
                  onClick={(event) => {
                    this.jump(event, entry, href);
                  }}
                >
                  {entry.name}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    );
  }
}
