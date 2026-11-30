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
