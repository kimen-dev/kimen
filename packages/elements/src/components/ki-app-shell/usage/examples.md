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
