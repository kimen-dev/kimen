# ki-artifact

> Frame a versioned artifact with preview, original source and host actions.

## When to use

present a generated page, document, chart or component that has revisions.

## When not to use

present a short source snippet or a file without preview controls.

## Examples

# ki-artifact examples

Give the frame a heading and kind. Provide `srcdoc` for literal source, an HTTPS `src` for a sandboxed external preview, or use the preview slot for application-authored content. Respond to `ki-version-change` with the selected revision content. Handle `ki-copy`, `ki-download` and `ki-open` to integrate the controls with your application. The preview frame is titled and revision changes are announced.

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
- `kind` (string, default ''): Visible artifact type, such as HTML, Markdown or Chart. Also hints at the source grammar.
- `label` (string, default 'Artifact'): Localized name when the artifact has no heading.
- `next-label` (string, default 'Next version'): Name of the next revision control.
- `open-label` (string, default 'Open in a panel'): Name of the open control.
- `preview-label` (string, default 'Preview'): Label of the preview option and prefix of the iframe title.
- `previous-label` (string, default 'Previous version'): Name of the previous revision control.
- `src` (string | undefined, URL): Optional HTTPS URL for a sandboxed preview.
- `srcdoc` (string | undefined): Original source text, displayed literally in code and fallback preview.
- `version` (number, default 1): Selected revision, starting at one. Changing revision asks the host to replace the content.
- `version-label` (string, default 'Version {version} of {versions}'): Revision announcement template. Use {version} and {versions} for the numbers.
- `versions` (number, default 1): Number of available revisions.
- `view` ("code" | "preview", default 'preview'): Pane currently visible.
- `view-label` (string, default 'Show'): Accessible name of the view selector.

## Slots

- `preview`: Application-authored preview content used in place of URL or text.

## Parts

- `body`: The preview or code pane.
- `frame`: The outer artifact surface.
- `header`: Type, title, version and controls.

## Events

- `ki-copy` (CustomEvent<KiArtifactAction & { value: string }>): Emitted after source is copied successfully.
- `ki-download` (CustomEvent<KiArtifactAction>): Emitted when the reader requests a download of the selected revision.
- `ki-open` (CustomEvent<KiArtifactAction>): Emitted when the reader requests opening the selected revision elsewhere.
- `ki-version-change` (CustomEvent<KiArtifactAction>): Emitted when a reader chooses another revision. Supply updated content for that revision.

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
- `--ki-code-bg`: Solid backing for the header and source. Default: `var(--ki-surface-s1)`.
- `--ki-code-border`: Frame and header divider. Default: `var(--ki-outline-low-em)`.
- `--ki-code-border-width`: Width of the frame and header divider. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-code-comment`: Supporting syntax ink for comments. Default: `var(--ki-text-supporting)`.
- `--ki-code-fg`: Default source ink. Default: `var(--ki-text-high-em)`.
- `--ki-code-font-family`: Typeface for source and line numbers. Default: `var(--ki-typography-family-mono)`.
- `--ki-code-font-size`: Compact text size for caption and source. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-code-line-height`: Line box height for caption and source. Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-code-radius`: Corner radius of the figure. Default: `var(--ki-radius-component-lg)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-menu-max-block-size`: Maximum popup height, bounded by the viewport. Default: `var(--ki-menu-layout-block-max)`.
- `--ki-surface-base`: Deprecated alias kept for pre-Fase-1 consumers; use ki.surface.s0. Default: onmars `light-dark(var(--ki-surface-s1),var(--ki-surface-s0))`, material3 `var(--ki-surface-s0)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
