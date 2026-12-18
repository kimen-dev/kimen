# ki-artifact

> Frame a versioned artifact with preview, original source and host actions.

## When to use

present a generated page, document, chart or component that has revisions.

## When not to use

present a short source snippet or a file without preview controls.

## Examples

# ki-artifact examples

Give the frame a heading and kind. Provide `srcdoc` for literal source and an offline HTML preview, or an HTTPS `src` for a sandboxed external preview. An application-authored preview slot takes precedence. After `ki-version-change`, supply the requested content and set `version` in the same update or after the content. Handle `ki-copy`, `ki-download` and `ki-open` to integrate the controls with your application. The preview frame is titled and revision changes are announced.

## Preview

```html
<ki-artifact heading="Launch week" kind="html" version="3" versions="3" srcdoc="&lt;h1&gt;Launch week&lt;/h1&gt;"><p slot="preview">Five new components, one a day.</p></ki-artifact>
```

## Code

```html
<ki-artifact heading="Launch week" kind="html" view="code" srcdoc="&lt;h1&gt;Launch week&lt;/h1&gt;"></ki-artifact>
```

## Empty

```html
<ki-artifact heading="Report"></ki-artifact>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-artifact`: the default, only the tokens ki-artifact needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `code-label` (string, default 'Code'): Label of the source option.
- `copied-label` (string, default 'Copied'): Clipboard success announcement.
- `copy-error-label` (string, default "Couldn't copy"): Clipboard failure announcement.
- `copy-label` (string, default 'Copy code'): Name of the clipboard control.
- `download-label` (string, default 'Download'): Name of the download control.
- `empty-label` (string, default 'No content available'): Message when the selected pane has no supplied content.
- `heading` (string, required, default ''): Artifact title displayed in the header and used to name the region.
- `hide-open` (boolean, default false): Hide Open when the artifact is already in its final panel or the host has no open action. Leave false when the host can reveal it in another panel.
- `kind` (string, default ''): Visible artifact type, such as HTML, Markdown or Chart. Also hints at the source grammar.
- `label` (string, default 'Artifact'): Localized name when the artifact has no heading.
- `next-label` (string, default 'Next version'): Name of the next revision control.
- `open-label` (string, default 'Open in a panel'): Name of the open control.
- `preview-label` (string, default 'Preview'): Label of the preview option and prefix of the iframe title.
- `preview-only` (boolean, default false): Use for artifacts with a preview and no source, hiding the view switch and keeping Preview active. Leave false when source inspection is available.
- `previous-label` (string, default 'Previous version'): Name of the previous revision control.
- `src` (string | undefined, URL): Optional absolute HTTPS URL without credentials for a sandboxed preview.
- `srcdoc` (string | undefined): Original source displayed literally in Code and as sandboxed, offline HTML in Preview.
- `subtitle` (string | undefined): Optional supporting context displayed below the heading.
- `version` (number, default 1): Displayed revision, starting at one. Set it with or after the requested revision's content.
- `version-label` (string, default 'Version {version} of {versions}'): Revision announcement template. Use {version} and {versions} for the numbers.
- `versions` (number, default 1): Number of available revisions.
- `view` ("code" | "preview", default 'preview'): Pane currently visible.
- `view-label` (string, default 'Show'): Accessible name of the view selector.

## JavaScript properties

None.

## Slots

- `after-download`: Application-authored action after Download.
- `before-download`: Application-authored action before Download.
- `preview`: Application-authored preview content used in place of the iframe.

## Parts

- `body`: The preview or code pane.
- `frame`: The outer artifact surface.
- `header`: Type, title, version and controls.

## Events

- `ki-copy` (CustomEvent<KiArtifactAction & { value: string }>): Emitted after source is copied successfully.
- `ki-download` (CustomEvent<KiArtifactAction>): Emitted when the reader requests a download of the selected revision.
- `ki-open` (CustomEvent<KiArtifactAction>): Emitted when the reader requests opening the selected revision elsewhere.
- `ki-version-change` (CustomEvent<KiArtifactAction>): Requests a revision. Supply its updated content and set version to commit it.

## Methods

None.

## CSS custom properties

- `--ki-artifact-bg`: Artifact surface. Default: `var(--ki-card-bg)`.
- `--ki-artifact-fg`: Artifact text. Default: `var(--ki-card-fg)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-header-padding`: dimension used by the card component for header padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-radius`: 16px card corner radius. Increase it for larger cards. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-code-bg`: Solid backing for the header and source. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-surface-s1)`.
- `--ki-code-border`: Frame and header divider. Default: `var(--ki-outline-low-em)`.
- `--ki-code-border-width`: Width of the frame and header divider. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-code-comment`: Supporting syntax ink for comments. Default: `var(--ki-text-supporting)`.
- `--ki-code-fg`: Default source ink. Default: `var(--ki-text-high-em)`.
- `--ki-code-font-size`: Compact text size for caption and source. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-code-radius`: Corner radius of the figure. Default: onmars `var(--ki-card-radius)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-control-border-width`: Stroke width of the boundary of a compact control. Default: `var(--ki-size-border-hairline)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-20xl`: The 20xl spacing step for a stack or grid gap. Default: `var(--ki-space-20xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-menu-max-block-size`: Maximum popup height, bounded by the viewport. Default: `var(--ki-menu-layout-block-max)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-surface-base`: Deprecated alias kept for pre-Fase-1 consumers; use ki.surface.s0. Default: onmars `light-dark(var(--ki-surface-s1),var(--ki-surface-s0))`, material3 `var(--ki-surface-s0)`.
- `--ki-surface-s2`: semantic color for surface s2. Default: onmars `light-dark(var(--ki-color-gray-100),var(--ki-color-dark-800))`, material3 `light-dark(#f3edf7,#211f26)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
