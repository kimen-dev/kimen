# ki-json-viewer examples

Use JSON Viewer for tool results and API responses. Pass a JSON value through the JavaScript `value` property, or pass serialized JSON through `json`. A direct child script with type `application/json` is also supported in authored HTML. The copy controls use JSON Pointer paths and serialize values as JSON. Branches show 25 children at a time and long strings reveal more on demand. Tab to a branch and press Enter or Space to toggle it.

## Expanded

```html
<ki-json-viewer label="Tool result" expand="2" json='{"tool":"search","input":{"query":"form"},"count":3,"partial":false,"error":null}'></ki-json-viewer>
```

## Folded

```html
<ki-json-viewer label="Folded response" expand="0" json='[1,2,3]'></ki-json-viewer>
```

## Invalid

```html
<ki-json-viewer label="Invalid input" json="{"></ki-json-viewer>
```

## Large

```html
<ki-json-viewer label="Paged array" copyable="false" json='[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25]'></ki-json-viewer>
```

Each member uses a route icon for Copy path and the standard copy icon for Copy value.
