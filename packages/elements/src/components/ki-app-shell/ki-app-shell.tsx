import '../../../icons/menu.js';
import { Component, Element, Event, h, Host, Listen, Prop, State, Watch } from '@stencil/core';
import { isServer } from '../../utils/is-server';
import { localizer, watchLocale } from '../../utils/locale';
import { focusThroughShadow } from '../../utils/shadow-focus';

const DEFAULT_BREAKPOINT = '760px';

interface EventEmitter<T> {
  emit(detail: T): CustomEvent<T>;
}

/**
 * Responsive application frame with navigation, header, main and an optional aside.
 *
 * @whenToUse Frame a multi-screen application with a persistent set of destinations.
 * @whenNotToUse Lay out a single document or an isolated section. Use a stack or grid.
 * @slot - A main element or the contents of the main landmark.
 * @slot nav - A ki-sidebar with the application's full navigation.
 * @slot header - Header content, a native header or a ki-top-nav.
 * @slot mobile-nav - Optional ki-mobile-nav with primary destinations.
 * @slot aside - Supporting content in the complementary region, which opens while it has content.
 * @slot skip - Optional native skip link for an authored main landmark.
 * @part frame - The application layout.
 * @part header - The header row.
 * @part navigation - Desktop navigation container.
 * @part main - Main content container and fallback focus target.
 * @part aside - Complementary region.
 * @part skip - Built-in skip link.
 * @part mobile-trigger - Button that opens the compact drawer.
 */
@Component({ tag: 'ki-app-shell', styleUrl: 'ki-app-shell.css', shadow: true })
export class KiAppShell {
  @Element() private readonly host!: HTMLElement;

  /** CSS inline size below which the full navigation moves to the drawer. */
  @Prop() collapseAt = DEFAULT_BREAKPOINT;

  /**
   * Shows the complementary region even when it has no content.
   * Otherwise the region opens by itself while it has content.
   */
  @Prop({ reflect: true }) aside = false;

  /** Optional accessible name of the application group. */
  @Prop() label = '';

  /** Collapsed state of the supplied sidebar. Programmatic updates are silent. */
  @Prop({ mutable: true, reflect: true }) collapsed = false;

  /** Label for the complementary region. */
  @Prop() asideLabel = 'Related content';

  /** Label for the built-in skip link. */
  @Prop() skipLabel = 'Skip to main content';

  /**
   * Use inside a page that already owns its main landmark and skip link.
   * Keep the default for a top-level application shell.
   * @default false
   */
  @Prop() embedded = false;

  /** Name of the navigation drawer and its trigger. */
  @Prop() navigationLabel = 'Navigation';

  /** Accessible name of the drawer's dismissal button. */
  @Prop() closeNavigationLabel = 'Close navigation';

  /** Reports the reflected collapsed state after the sidebar is toggled by the user. */
  @Event({ eventName: 'ki-app-shell-change', cancelable: false })
  shellChange!: EventEmitter<{ collapsed: boolean }>;

  @State() private resizedCompact?: boolean;
  @State() private drawerOpen = false;
  @State() private nativeMain = false;
  @State() private nativeAside = false;
  @State() private hasAsideContent = false;
  @State() private headerKind: 'default' | 'plain' | 'landmark' = 'default';
  @State() private hasNavigation = false;

  private initialCompact: boolean | undefined;
  private asideFallback: { element: HTMLElement; label: string } | undefined;
  private trigger: HTMLKiIconButtonElement | undefined;
  private restoreResizeFocus = false;

  private get compact(): boolean {
    return this.resizedCompact ?? this.initialCompact ?? false;
  }

  private probe: HTMLElement | undefined;
  private observer: ResizeObserver | undefined;
  private asideObserver: MutationObserver | undefined;
  private drawer: HTMLKiDrawerElement | undefined;
  private main: HTMLElement | undefined;
  private focusAfterResize: HTMLElement | undefined;

  private get navigation(): HTMLElement | null {
    return this.host.querySelector(':scope > [slot="nav"]');
  }

  private get authoredMain(): HTMLElement | null {
    return this.host.querySelector(':scope > main:not([slot])');
  }

  private unwatchLocale: (() => void) | undefined;

  /** The region name in the host's language, unless `asideLabel` was set. */
  private get regionLabel(): string {
    return localizer(this.host, 'ki-app-shell')('asideLabel', this.asideLabel);
  }

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host, () => {
      this.syncAsideLabel();
    });
    this.syncSlots();
    this.observeAside();
    this.observeWidth();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.observer = undefined;
    this.asideObserver?.disconnect();
    this.asideObserver = undefined;
    this.drawerOpen = false;
    this.focusAfterResize = undefined;
    this.restoreResizeFocus = false;
  }

  componentDidLoad(): void {
    this.observeWidth();
    this.syncSidebar();
  }

  componentDidRender(): void {
    this.markDrawerSidebar();
    const target = this.focusAfterResize;
    if (!target) return;
    this.focusAfterResize = undefined;
    if (this.compact && this.drawer) {
      void this.drawer.show().then(() => {
        if (this.compact && this.drawerOpen) target.focus();
      });
    } else {
      if (target === this.authoredMain && !target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus();
    }
  }

  /** A drawer has no icon rail: the sidebar shows expanded there, state untouched. */
  private markDrawerSidebar(): void {
    const sidebar = this.navigation;
    if (sidebar?.localName === 'ki-sidebar')
      sidebar.toggleAttribute('data-ki-drawer', this.compact);
  }

  @Watch('collapsed')
  protected syncSidebar(): void {
    const sidebar = this.navigation;
    if (sidebar?.localName === 'ki-sidebar') {
      (sidebar as HTMLKiSidebarElement).collapsed = this.collapsed;
    }
  }

  // The aside slot is not rendered while the region is hidden, so it cannot
  // report assigned nodes. Watch the host's own children and their slot names.
  private observeAside(): void {
    if (isServer || this.asideObserver) return;
    this.asideObserver = new MutationObserver((records) => {
      if (
        records.some((record) =>
          record.type === 'attributes'
            ? record.target.parentNode === this.host
            : record.target === this.host,
        )
      ) {
        this.syncAsideLabel();
      }
    });
    this.asideObserver.observe(this.host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['slot'],
    });
  }

  private observeWidth(): void {
    if (isServer) return;
    if (!this.probe || this.observer) return;
    this.observer = new ResizeObserver(this.syncWidth);
    this.observer.observe(this.host);
    this.observer.observe(this.probe);
    this.syncWidth();
  }

  private isNarrowerThan(probe: HTMLElement): boolean {
    const measure = probe.parentElement;
    return (
      measure !== null &&
      Number.parseFloat(getComputedStyle(measure).inlineSize) <
        Number.parseFloat(getComputedStyle(probe).inlineSize)
    );
  }

  private measureInitialWidth(breakpoint: string): boolean {
    if (isServer) return false;
    const root = this.host.shadowRoot;
    if (!root) return false;
    // Render runs with the host's stylesheet attached. A temporary probe can
    // resolve percentages and custom properties before choosing the first frame.
    const measure = this.host.ownerDocument.createElement('div');
    measure.className = 'measure';
    const probe = this.host.ownerDocument.createElement('div');
    probe.style.inlineSize = breakpoint;
    measure.append(probe);
    root.append(measure);
    const compact = this.isNarrowerThan(probe);
    measure.remove();
    return compact;
  }

  private readonly syncWidth = (): void => {
    const probe = this.probe;
    if (!probe) return;
    const compact = this.isNarrowerThan(probe);
    if (compact === this.compact) return;

    const nav = this.navigation;
    const root = this.host.getRootNode() as Document | ShadowRoot;
    let active = root.activeElement;
    if (nav && active instanceof HTMLElement && nav.contains(active)) {
      while (active.shadowRoot?.activeElement instanceof HTMLElement) {
        active = active.shadowRoot.activeElement;
      }
      this.focusAfterResize = active as HTMLElement;
    } else if (!compact && active?.closest('[slot="mobile-nav"]')?.parentElement === this.host) {
      const href = (active.shadowRoot?.activeElement ?? active).getAttribute('href');
      const route = Array.from(
        nav?.querySelectorAll<HTMLElement>('a[href], ki-sidebar-item[href]') ?? [],
      ).find((item) => item.getAttribute('href') === href);
      this.focusAfterResize = route
        ? (route.shadowRoot?.querySelector('a') ?? route)
        : (this.authoredMain ?? this.main);
    } else if (
      !compact &&
      this.host.shadowRoot?.activeElement?.matches('ki-drawer, [part="mobile-trigger"]')
    ) {
      this.focusAfterResize = this.authoredMain ?? this.main;
    }
    this.drawerOpen = compact && this.focusAfterResize !== undefined;
    this.restoreResizeFocus = this.drawerOpen;
    this.resizedCompact = compact;
  };

  private readonly syncSlots = (): void => {
    this.nativeMain = this.authoredMain !== null;
    this.syncAsideLabel();
    this.hasNavigation = this.navigation !== null;
    this.syncSidebar();
    this.markDrawerSidebar();
    const header = this.host.querySelector(':scope > [slot="header"]');
    this.headerKind = !header
      ? 'default'
      : header.matches('header, [role="banner"]')
        ? 'landmark'
        : 'plain';
  };

  @Watch('asideLabel')
  protected syncAsideLabel(): void {
    const aside = this.host.querySelector<HTMLElement>(':scope > aside[slot="aside"]');
    this.nativeAside = aside !== null;
    this.hasAsideContent = this.host.querySelector(':scope > [slot="aside"]') !== null;
    const label = this.regionLabel;
    const fallback = this.asideFallback;
    if (fallback && fallback.element.getAttribute('aria-label') === fallback.label) {
      if (fallback.element === aside && fallback.label === label) return;
      fallback.element.removeAttribute('aria-label');
    }
    this.asideFallback = undefined;
    if (
      aside &&
      !aside.hasAttribute('aria-label') &&
      !aside.getAttribute('aria-labelledby')?.trim() &&
      label
    ) {
      aside.setAttribute('aria-label', label);
      this.asideFallback = { element: aside, label };
    }
  }

  private readonly skipToMain = (event: MouseEvent): void => {
    const main = this.authoredMain ?? this.main;
    if (!main) return;
    event.preventDefault();
    if (!main.hasAttribute('tabindex')) main.tabIndex = -1;
    main.focus();
  };

  @Listen('ki-sidebar-change')
  protected onSidebarChange(event: CustomEvent<{ collapsed: boolean }>): void {
    if (event.target !== this.navigation) return;
    this.collapsed = event.detail.collapsed;
    this.shellChange.emit({ collapsed: this.collapsed });
  }

  @Listen('ki-close')
  protected onDrawerClose(event: CustomEvent): void {
    if (event.composedPath()[0] !== this.drawer) return;
    queueMicrotask(() => {
      if (event.defaultPrevented || this.drawer?.open) return;
      this.drawerOpen = false;
      if (this.restoreResizeFocus && this.trigger) focusThroughShadow(this.trigger);
      this.restoreResizeFocus = false;
    });
  }

  @Listen('click')
  protected onNavigationClick(event: MouseEvent): void {
    const drawer = this.drawer;
    if (
      !drawer?.open ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !event.composedPath().includes(drawer)
    )
      return;

    if (event.composedPath().some((target) => target instanceof HTMLAnchorElement && target.href)) {
      void drawer.close();
    }
  }

  private readonly openNavigation = (event: MouseEvent): void => {
    if (event.currentTarget instanceof HTMLElement) focusThroughShadow(event.currentTarget);
    this.drawerOpen = true;
  };

  render() {
    const text = localizer(this.host, 'ki-app-shell');
    const length = (this.collapseAt || DEFAULT_BREAKPOINT).trim();
    const breakpoint = CSS.supports('inline-size', `max(0px, ${length})`)
      ? length
      : DEFAULT_BREAKPOINT;
    this.initialCompact ??= this.measureInitialWidth(breakpoint);
    const Header = this.headerKind === 'landmark' || this.embedded ? 'div' : 'header';
    const Aside = this.nativeAside ? 'div' : 'aside';
    return (
      <Host role={this.label ? 'group' : undefined} aria-label={this.label || undefined}>
        <div class="measure" aria-hidden="true">
          <div
            class="breakpoint"
            style={{ inlineSize: breakpoint }}
            ref={(probe) => {
              this.probe = probe;
            }}
          />
        </div>
        {!this.embedded && (
          <slot name="skip">
            <a part="skip" href="#main" onClick={this.skipToMain}>
              {text('skipLabel', this.skipLabel)}
            </a>
          </slot>
        )}
        <div
          part="frame"
          class={{ compact: this.compact, 'has-aside': this.aside || this.hasAsideContent }}
        >
          {this.compact ? (
            <ki-drawer
              key="drawer"
              heading={text('navigationLabel', this.navigationLabel)}
              closeLabel={text('closeNavigationLabel', this.closeNavigationLabel)}
              placement="start"
              open={this.drawerOpen}
              ref={(drawer) => {
                this.drawer = drawer;
              }}
            >
              <slot name="nav" onSlotchange={this.syncSlots} />
            </ki-drawer>
          ) : (
            <div key="sidebar" part="navigation">
              <slot name="nav" onSlotchange={this.syncSlots} />
            </div>
          )}
          <div part="header">
            {this.compact && this.hasNavigation && (
              <ki-icon-button
                part="mobile-trigger"
                variant="quaternary"
                label={text('navigationLabel', this.navigationLabel)}
                expanded={this.drawerOpen}
                aria-haspopup="dialog"
                onClick={this.openNavigation}
                ref={(trigger) => {
                  this.trigger = trigger;
                }}
              >
                <ki-icon name="menu" />
              </ki-icon-button>
            )}
            <Header class="header-content">
              <slot name="header" onSlotchange={this.syncSlots}>
                {this.headerKind === 'default' && (
                  <ki-top-nav class="fallback-header" variant="app-bar" scrollBehavior="none" />
                )}
              </slot>
            </Header>
          </div>
          <div
            id="main"
            part="main"
            {...(this.nativeMain || this.embedded ? {} : { role: 'main', tabIndex: -1 })}
            ref={(main) => {
              this.main = main;
            }}
          >
            <slot onSlotchange={this.syncSlots} />
          </div>
          {(this.aside || this.hasAsideContent) && (
            <Aside
              part="aside"
              aria-label={this.nativeAside ? undefined : text('asideLabel', this.asideLabel)}
            >
              <slot name="aside" onSlotchange={this.syncSlots} />
            </Aside>
          )}
          {this.compact && (
            <div class="mobile">
              <slot name="mobile-nav" />
            </div>
          )}
        </div>
      </Host>
    );
  }
}
