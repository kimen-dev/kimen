# ki-app-shell

> Responsive application frame with navigation, header, main and an optional aside.

## When to use

Frame a multi-screen application with a persistent set of destinations.

## When not to use

Lay out a single document or an isolated section. Use a stack or grid.

## Examples

# Application shell examples

Set `collapsed` on the shell to start in the icon rail. Listen for `ki-app-shell-change` when you need to save the preference.

```html
<ki-app-shell collapsed>
  <ki-top-nav slot="header" variant="app-bar" title="Overview"></ki-top-nav>
  <ki-sidebar slot="nav" collapsible label="Workspace routes">
    <ki-sidebar-item icon-name="house"><a href="#overview">Overview</a></ki-sidebar-item>
  </ki-sidebar>
  <main id="overview" tabindex="-1"><h1>Overview</h1></main>
  <ki-mobile-nav slot="mobile-nav" label="Primary routes">
    <ki-mobile-nav-item icon-name="house"><a href="#overview">Overview</a></ki-mobile-nav-item>
  </ki-mobile-nav>
</ki-app-shell>
```

Author the native layout when the page must work before registration. Keep the skip link first and make its fragment target focusable. Any CSS for the unenhanced layout can target `ki-app-shell:not(:defined)`.

```html
<style>
  ki-app-shell:not(:defined) {
    display: block;
  }

  @media (min-width: 760px) {
    ki-app-shell:not(:defined) {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: var(--ki-layout-spacing-lg);
    }

    ki-app-shell:not(:defined) > :is(header, [slot="skip"]) {
      grid-column: 1 / -1;
    }
  }
</style>

<ki-app-shell>
  <a slot="skip" href="#content">Skip to main content</a>
  <header slot="header">Workspace</header>
  <nav slot="nav" aria-label="Workspace routes"><a href="#content">Overview</a></nav>
  <main id="content" tabindex="-1"><h1>Overview</h1></main>
</ki-app-shell>
```

Dock an inspection panel beside a table. The region opens while a child has `slot="aside"` and closes when it is removed, so a server fragment can fill and empty it. Set the `aside` attribute only to keep the region open with an empty slot. Size and pad the region with its tokens.

```html
<ki-app-shell style="--ki-app-shell-aside-size: 22rem; --ki-app-shell-aside-padding: var(--ki-space-3xl)">
  <a slot="skip" href="#open">Skip to main content</a>
  <header slot="header">Incidents</header>
  <ki-sidebar slot="nav" label="Incident routes">
    <ki-sidebar-item icon-name="inbox"><a href="#open">Open</a></ki-sidebar-item>
  </ki-sidebar>
  <main id="open" tabindex="-1">
    <h1>Open incidents</h1>
    <table>
      <thead><tr><th scope="col">Incident</th><th scope="col">Status</th></tr></thead>
      <tbody>
        <tr><td><a href="/incidents/42" hx-get="/incidents/42/panel" hx-target="#panel" hx-swap="outerHTML">INC-42</a></td><td>Investigating</td></tr>
      </tbody>
    </table>
  </main>
  <aside slot="aside" id="panel" aria-label="Incident details"><h2>INC-42</h2><p>Investigating</p></aside>
</ki-app-shell>
```

The panel request returns an element with `slot="aside"`. Answer with nothing to close it, or swap the element out.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-app-shell`: the default, only the tokens ki-app-shell needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `aside` (boolean, default false): Shows the complementary region even when it has no content. Otherwise the region opens by itself while it has content.
- `aside-label` (string, default 'Related content'): Label for the complementary region.
- `close-navigation-label` (string, default 'Close navigation'): Accessible name of the drawer's dismissal button.
- `collapse-at` (string, default '760px'): CSS inline size below which the full navigation moves to the drawer.
- `collapsed` (boolean, default false): Collapsed state of the supplied sidebar. Programmatic updates are silent.
- `embedded` (boolean, default false): Use inside a page that already owns its main landmark and skip link. Keep the default for a top-level application shell.
- `label` (string, default ''): Optional accessible name of the application group.
- `navigation-label` (string, default 'Navigation'): Name of the navigation drawer and its trigger.
- `skip-label` (string, default 'Skip to main content'): Label for the built-in skip link.

## JavaScript properties

None.

## Slots

- (default): A main element or the contents of the main landmark.
- `aside`: Supporting content in the complementary region, which opens while it has content.
- `header`: Header content, a native header or a ki-top-nav.
- `mobile-nav`: Optional ki-mobile-nav with primary destinations.
- `nav`: A ki-sidebar with the application's full navigation.
- `skip`: Optional native skip link for an authored main landmark.

## Parts

- `aside`: Complementary region.
- `frame`: The application layout.
- `header`: The header row.
- `main`: Main content container and fallback focus target.
- `mobile-trigger`: Button that opens the compact drawer.
- `navigation`: Desktop navigation container.
- `skip`: Built-in skip link.

## Events

- `ki-app-shell-change` (CustomEvent<{ collapsed: boolean }>): Reports the reflected collapsed state after the sidebar is toggled by the user.

## Methods

None.

## CSS custom properties

- `--ki-app-shell-aside-padding`: Inset of the complementary region. Follows the content inset by default. Default: `var(--ki-app-shell-content-padding)`.
- `--ki-app-shell-aside-size`: Inline size of the complementary region's column in the wide layout. Automatic sizes it to its content. Default: `auto`.
- `--ki-app-shell-bg`: Application surface. Default: `var(--ki-surface-base)`.
- `--ki-app-shell-content-padding`: Content inset. Default: `var(--ki-space-7xl)`.
- `--ki-app-shell-divider-color`: Region divider. Default: `var(--ki-card-border-color)`.
- `--ki-app-shell-fallback-header-height`: Built-in top bar height. Default: onmars `var(--ki-app-shell-header-height)`, material3 `var(--ki-app-bar-height)`.
- `--ki-app-shell-fg`: Application text. Default: `var(--ki-text-high-em)`.
- `--ki-app-shell-header-height`: Header minimum height. Default: `var(--ki-button-xl-height)`.
- `--ki-app-shell-header-padding`: Header inset. Default: `var(--ki-space-3xl)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-link-fg`: Accent ink for primary links. Default: `var(--ki-text-primary-high-em)`.
- `--ki-link-font-family`: Body typeface used by link text. Default: `var(--ki-typography-family-body)`.
- `--ki-link-font-weight`: Link weight. Defaults to the surrounding text weight. Default: `inherit`.
- `--ki-link-hover-fg`: Primary hover ink. Defaults to the resting ink. Default: `inherit`.
- `--ki-link-radius`: Corner radius used by the link focus outline. Default: `var(--ki-corner-inline)`.
- `--ki-link-underline-offset`: Space between link text and its underline. Default: `var(--ki-typography-underline-offset)`.
- `--ki-link-underline-thickness`: Resting underline thickness. Default: `var(--ki-typography-underline-thickness)`.
- `--ki-link-underline-thickness-hover`: Underline thickness under a hover-capable pointer. Default: `var(--ki-typography-underline-thickness-hover)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-surface-hover-overlay`: semantic color for surface hover overlay. Default: onmars `light-dark(var(--ki-color-white-5),var(--ki-color-black-5))`, material3 `light-dark(rgba(29,27,32,0.08),var(--ki-color-white-8))`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-family-display`: semantic font family for typography family display. Default: `var(--ki-font-family-display)`.
- `--ki-typography-line-height-heading-3`: semantic dimension for typography line height heading 3. Default: `var(--ki-font-line-height-heading-3)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-heading-3`: semantic dimension for typography size heading 3. Default: `var(--ki-font-size-heading-3)`.
- `--ki-typography-weight-display-medium`: semantic font weight for typography weight display medium. Default: `var(--ki-font-weight-display-medium)`.
