import { Build, Component, Element, Host, Prop, forceUpdate, h } from '@stencil/core';

import { getIcon, subscribeIcons } from '../../utils/icon-registry.mjs';

export type KiIconSize = 'sm' | 'md' | 'lg' | 'inherit';

const warnedNames = new Set<string>();
// What the lazy loader publishes while it imports glyph modules: the promise
// that settles when every module it has requested has loaded or failed.
const loadingKey = Symbol.for('kimen.icon-loading.v1');

// Warn once per name, and only after registration has settled: the page's own
// imports have run, and the lazy loader, if it saw the name, has finished.
function warnWhenStillUnregistered(name: string): void {
  if (name === '' || warnedNames.has(name)) return;
  warnedNames.add(name);
  void (async () => {
    await new Promise((resolve) => setTimeout(resolve));
    if (document.readyState !== 'complete') {
      await new Promise((resolve) => {
        window.addEventListener('load', resolve, { once: true });
      });
    }
    const loading = (globalThis as { [loadingKey]?: () => Promise<unknown> })[loadingKey];
    await loading?.();
    if (getIcon(name) === undefined) {
      console.warn(
        `[Kimen] ki-icon "${name}" draws nothing. Import "@kimen/elements/icons/${name}", or write the name as an attribute for the lazy loader to import.`,
      );
    }
  })();
}

/**
 * A static Lucide glyph selected by name from the application's per-icon imports.
 *
 * @whenToUse show a named glyph next to text, or give a standalone meaningful
 * glyph an accessible label. Import `@kimen/elements/icons/<name>`, or let the
 * lazy loader import it from the `name` attribute. A glyph that registers
 * after the component rendered is drawn as soon as it registers. A guarded
 * surface renders only names its host registered.
 * @whenNotToUse make an icon interactive, accept arbitrary SVG or URLs, or
 * replace the accessible name of a control. Use the control's own label.
 */
@Component({
  tag: 'ki-icon',
  styleUrl: 'ki-icon.css',
  shadow: true,
})
export class KiIcon {
  @Element() private readonly host!: HTMLElement;

  private stopListening: (() => void) | undefined;

  /** Lucide name made available by a per-icon import. An unavailable name draws no glyph. */
  @Prop() name!: string;

  /**
   * Glyph size. Inherit follows the surrounding text at 1em. A width and height
   * set on the element itself, by the page or a component's slot, size the glyph
   * instead: it fills the element's box.
   */
  @Prop({ reflect: true }) size: KiIconSize = 'inherit';

  /** Accessible name for a meaningful glyph. Omit it when nearby text already conveys the meaning. */
  @Prop() label?: string;

  // Private: a public lifecycle method would change the frozen root signature.
  private connectedCallback(): void {
    // A glyph can register after the first render: draw it when it does.
    // The server renders once and never disconnects, so it keeps no listener.
    if (Build.isBrowser) {
      this.stopListening = subscribeIcons((registered) => {
        if (registered === this.name) forceUpdate(this.host);
      });
    }
    // The glyph may have registered while the element was detached.
    forceUpdate(this.host);
  }

  private disconnectedCallback(): void {
    this.stopListening?.();
    this.stopListening = undefined;
  }

  render() {
    const markup = getIcon(this.name);
    // Stencil replaces NODE_ENV in both lazy and custom-element bundles.
    if (process.env.NODE_ENV === 'development' && Build.isBrowser && markup === undefined) {
      warnWhenStillUnregistered(this.name);
    }
    const label = markup === undefined ? undefined : this.label?.trim();
    const labelled = Boolean(label);

    // Explicit vnode identities keep Stencil’s build-wide JSX key counter
    // stable for the other components. A new name replaces the SVG node.
    return (
      <Host
        key="icon"
        role={labelled ? 'img' : undefined}
        aria-label={labelled ? label : undefined}
        aria-hidden={labelled ? undefined : 'true'}
      >
        {markup !== undefined && (
          // Only geometry verified by generate-icons.mjs reaches this lookup.
          // The name never contributes any markup.
          <svg
            key={this.name}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
            focusable="false"
            ref={(svg) => {
              if (svg) svg.innerHTML = markup;
            }}
          />
        )}
      </Host>
    );
  }
}
