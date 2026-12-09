# ki-checkpoint

> A named conversation checkpoint with optional confirmed restoration.

## When to use

Offer a restore point between turns when an assistant changes files or application state.

## When not to use

Represent a branch of a message or the undo stack of an editor.

## Examples

# Using ki-checkpoint

Offer a named restore point between turns.

Set `restorable` and provide an identifier with `checkpoint-id`. Describe the effect with `consequence` and the optional `details` slot. Handle `ki-restore` in the application and set `result-label` when the outcome is known.

```html
<ki-checkpoint checkpoint-id="before-series" label="Before chart edits" time="14:02" restorable consequence="Edits after this point will be undone."></ki-checkpoint>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-checkpoint`: the default, only the tokens ki-checkpoint needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `cancel-label` (string, default 'Cancel'): Visible Cancel action label.
- `checkpoint-id` (string | undefined): Checkpoint identifier delivered with a confirmed restore request. Defaults to the element ID.
- `confirmation-label` (string, default 'Restore this checkpoint?'): Accessible name of the modal decision.
- `consequence` (string | undefined): Description of what restoration changes.
- `label` (string, required): Name of the point in conversation history.
- `restorable` (boolean, default false): Show the Restore action when a checkpoint identifier is available.
- `restore-label` (string, default 'Restore'): Visible Restore action label.
- `result-label` (string | undefined): Application-provided restoration result, announced politely when it changes.
- `time` (string | undefined): Human-readable checkpoint time.

## JavaScript properties

None.

## Slots

- `details`: Application-supplied descriptions of the changes restoration will undo.

## Parts

- `label`: Checkpoint text and time.
- `line`: Decorative rules beside the checkpoint.
- `row`: Checkpoint row.

## Events

- `ki-restore` (CustomEvent<{ id: string }>): Requests restoration after explicit approval. The application performs the restore.

## Methods

None.

## CSS custom properties

- `--ki-checkpoint-fg`: Checkpoint label ink. Default: `var(--ki-text-med-em)`.
- `--ki-checkpoint-line-color`: Checkpoint rule color. Default: `var(--ki-outline-med-em)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-spacing-action-gap`: Gap between distinct actions in a horizontal group. Default: `var(--ki-space-md)`.
- `--ki-spacing-action-inset`: Interior space at the edge of an action surface or divider. Default: `var(--ki-space-xs)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
