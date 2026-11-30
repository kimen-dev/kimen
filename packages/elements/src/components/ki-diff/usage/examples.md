# ki-diff examples

Provide `old` and `new` source or a single-file unified `patch` with hunk headers. Both layouts show the original and revised line numbers and label each addition or removal. Use the layout chooser to compare the revisions side by side or reveal folded context for more detail. Set `actions` to offer Accept and Reject and handle `ki-accept` and `ki-reject` in your application. Show more opens the next page of rows in a large comparison. If the work budget runs out, the viewer marks the unresolved range and disables Accept. Accept is also disabled for invalid patches.

## Unified

```html
<ki-diff filename="palette.ts" old="const limit = 10;" new="const limit = 8;" actions></ki-diff>
```

## Split

```html
<ki-diff layout="split" filename="palette.ts" old="const limit = 10;" new="const limit = 8;"></ki-diff>
```

## Context

```html
<ki-diff old="old&#10;0&#10;1&#10;2&#10;3&#10;4&#10;5&#10;6&#10;7&#10;8&#10;end" new="new&#10;0&#10;1&#10;2&#10;3&#10;4&#10;5&#10;6&#10;7&#10;8&#10;end"></ki-diff>
```

## Empty

```html
<ki-diff></ki-diff>
```

## Invalid patch

```html
<ki-diff patch="invalid"></ki-diff>
```
