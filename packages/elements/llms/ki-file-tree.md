# ki-file-tree

> Browse project paths with change badges and an optional source preview.

## When to use

inspect a set of files produced or changed by an agent.

## When not to use

browse a general hierarchy or compare two revisions of one file.

## Examples

# ki-file-tree examples

Supply project-relative paths and optional change statuses through `files` or the serialized `files-json` attribute. Select a file to receive `ki-select` with its path. The file tree uses arrow keys to browse folders and Space or Enter to select a row. Set `preview` and provide file content for an inline code block, or supply an application preview in the named slot.

## Preview

```html
<ki-file-tree selected="src/main.ts" preview files-json='[{"path":"src/main.ts","status":"modified","content":"const limit = 8;","highlight":"1"},{"path":"src/chart.ts","status":"added"},{"path":"README.md","status":"deleted"}]'></ki-file-tree>
```

## Collapsed

```html
<ki-file-tree files-json='[{"path":"src/main.ts"},{"path":"package.json"}]'></ki-file-tree>
```

## Empty

```html
<ki-file-tree files-json="[]"></ki-file-tree>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-file-tree`: the default, only the tokens ki-file-tree needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `added-label` (string, default 'Added'): Accessible status for added files.
- `added-marker-label` (string, default 'A'): Visible glyph for added files.
- `deleted-label` (string, default 'Deleted'): Accessible status for deleted files.
- `deleted-marker-label` (string, default 'D'): Visible glyph for deleted files.
- `empty-label` (string, default 'No files'): Message when there is no file to show.
- `empty-preview-label` (string, default 'No preview available'): Message when the selected file has no supplied content.
- `files-json` (string, required, default '[]'): Serialized array of file records with path, status, size and optional content, language or highlight.
- `label` (string, default 'Project files'): Header and accessible tree name.
- `modified-label` (string, default 'Modified'): Accessible status for modified files.
- `modified-marker-label` (string, default 'M'): Visible glyph for modified files.
- `preview` (boolean, default false): Displays the selected source or the named preview slot.
- `preview-label` (string, default 'Preview'): Accessible name of the preview pane.
- `selected` (string, default ''): Selected relative path.

## JavaScript properties

- `files` (readonly KiFileTreeFile[]): Project-relative paths and optional text previews, supplied through JavaScript.

## Slots

- `preview`: An optional application-provided preview of the selected file.

## Parts

- `files`: The file list and its header.
- `frame`: The outer surface.
- `preview`: The pane for selected file content.

## Events

- `ki-select` (CustomEvent<{ path: string }>): Emitted when the reader selects a file.

## Methods

None.

## CSS custom properties

- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-card-radius`: 16px card corner radius. Increase it for larger cards. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-code-border`: Frame and header divider. Default: `var(--ki-outline-low-em)`.
- `--ki-code-border-width`: Width of the frame and header divider. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-code-padding`: Inset of the source and leading caption edge. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-file-tree-bg`: File browser surface. Default: `var(--ki-card-bg)`.
- `--ki-file-tree-fg`: File browser text. Default: `var(--ki-card-fg)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-menu-max-block-size`: Maximum popup height, bounded by the viewport. Default: `var(--ki-menu-layout-block-max)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
