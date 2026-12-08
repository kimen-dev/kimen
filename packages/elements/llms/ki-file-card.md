# ki-file-card

> A compact attachment with file identity, upload state and an optional action.

## When to use

Show an attached file in a composer or a generated file in a message.

## When not to use

Pick or validate uploads with ki-file-upload or preview document content.

## Examples

# Using ki-file-card

Show the name, type, size and upload state of an attachment.

Give the card its original file name and size in bytes. Use `state="uploading"` with a known percentage, or leave progress unset while it is indeterminate. Use `error-label` for the application’s failure message. The `ki-file-action` event asks the application to remove or download the file.

```html
<ki-file-card name="q3-runs.csv" type="CSV" size="1468006" action="remove"></ki-file-card>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-file-card`: the default, only the tokens ki-file-card needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `action` ("download" | "none" | "remove", default 'none'): Which action the card offers.
- `download-label` (string, default 'Download'): Accessible download action, followed by the name.
- `error-label` (string, default 'Upload failed'): Visible and announced upload failure.
- `locale` (string | undefined): Locale for formatting byte counts and percentages.
- `name` (string, required, default ''): The original file name.
- `progress` (number | undefined): Upload percentage from 0 to 100. Omit for indeterminate progress.
- `remove-label` (string, default 'Remove'): Accessible remove action, followed by the name.
- `size` (number | undefined): Size in bytes.
- `state` ("error" | "ready" | "uploading", default 'ready'): Upload state, controlled by the application.
- `thumbnail` (string | undefined, URL): Optional HTTP(S) or relative thumbnail URL.
- `type` (string, default ''): File type or MIME type, displayed alongside size.
- `uploading-label` (string, default 'Uploading'): Visible upload status and prefix of the named progress indicator.

## JavaScript properties

- `thumbnailBlob` (Blob | undefined): Image Blob supplied by the application. Takes precedence over `thumbnail`. The card owns the preview URL and falls back to the file icon if it fails.

## Slots

None.

## Parts

- `card`: Attachment enclosure.
- `icon`: File-type tile or thumbnail.
- `name`: File name.
- `status`: Upload and error announcement.

## Events

- `ki-file-action` (CustomEvent<KiFileCardActionDetail>): Reports a remove or download request. The application performs it.

## Methods

None.

## CSS custom properties

- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-file-card-bg`: Attachment surface. Default: `var(--ki-card-bg)`.
- `--ki-file-card-border`: Attachment outline. Default: `var(--ki-card-border-color)`.
- `--ki-file-card-error-border`: Failed upload outline. Default: `var(--ki-outline-danger-med-em)`.
- `--ki-file-card-error-fg`: Failed upload ink. Default: `var(--ki-text-danger-high-em)`.
- `--ki-file-card-fg`: Attachment ink. Default: `var(--ki-text-high-em)`.
- `--ki-file-card-radius`: Attachment corner. Default: `var(--ki-card-radius)`.
- `--ki-file-card-tile-bg`: File tile surface. Default: `var(--ki-surface-s2)`.
- `--ki-file-card-tile-fg`: File type glyph. Default: `var(--ki-text-high-em)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-spacing-action-compact-gap`: Compact gap between adjacent toolbar actions. Default: `var(--ki-space-xxs)`.
- `--ki-spacing-action-inset`: Interior space at the edge of an action surface or divider. Default: `var(--ki-space-xs)`.
- `--ki-spacing-standard-inset`: Standard content inset. Default: `var(--ki-space-xl)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
