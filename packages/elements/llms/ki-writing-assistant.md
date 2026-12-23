# ki-writing-assistant

> An editor-side toolbar for requesting, reviewing and revisiting rewrites.

## When to use

offer writing help within a text field while keeping acceptance and history in the writer’s hands.

## When not to use

chat with an assistant or submit a prompt.

## Examples

# ki-writing-assistant

Review suggestions and revisit accepted drafts alongside an editor.

```html
<ki-textarea id="release-summary" label="Release summary" value="Charts and tables are ready."></ki-textarea>
<ki-writing-assistant for="release-summary" suggestion="The release includes charts and tables."></ki-writing-assistant>
```

```js
assistant.addEventListener('ki-writing-action', ({ detail }) => {
  void requestRewrite(detail.id, detail.value, detail.option).then((text) =>
    assistant.completeSuggestion(detail.requestId, text),
  );
});
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-writing-assistant`: the default, only the tokens ki-writing-assistant needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `accept-label` (string, default 'Accept suggestion'): Apply the proposed rewrite.
- `actions` (string): Available writing actions and optional tone or translation choices. HTML accepts a JSON array.
- `ai-label` (string, default 'AI'): Visible provenance label on an accepted rewrite.
- `ai-popover-label` (string, default 'About this content'): Name of the provenance popover.
- `ai-trigger-label` (string, default 'AI-generated: about this content'): Accessible provenance description.
- `back-label` (string, default 'Back to writing actions'): Return to the available actions from the choice menu.
- `fix-label` (string, default 'Fix spelling and grammar'): Default action to correct writing.
- `friendly-label` (string, default 'Friendly'): A tone choice.
- `improve-label` (string, default 'Improve writing'): Default action to improve a draft.
- `loading` (boolean, default false): Lock the attached editor while the application prepares a suggestion.
- `menu-label` (string, default 'Writing assistant'): Name of the writing actions menu.
- `next-label` (string, default 'Next version'): Name of the forwards history request.
- `original-label` (string, default 'Original'): Name of the original side of the comparison.
- `previous-label` (string, default 'Previous version'): Name of the backwards history request.
- `professional-label` (string, default 'Professional'): A tone choice.
- `reject-label` (string, default 'Reject suggestion'): Dismiss the proposed rewrite.
- `rewrite-label` (string, default 'Suggested rewrite'): Name of the proposed side of the comparison.
- `shorter-label` (string, default 'Make it shorter'): Default action to reduce length.
- `stop-label` (string, default 'Stop'): Name of the stop request.
- `suggestion` (string | undefined): Direct plain-text rewrite. An empty string proposes clearing the field. For async actions, deliver the result with completeSuggestion and its request ID.
- `for` (string | undefined, required, ID of another element of the same spec): ID of a same-root field with a string value and a read-only property.
- `tone-label` (string, default 'Change tone'): Default action to change tone.
- `translate-label` (string, default 'Translate'): Default action to translate a draft.
- `version` (number | undefined, minimum 1): One-based active version for application-managed history. Omit to use the newest.
- `version-label` (string, default 'Version {version} of {total}'): History announcement. The positions replace {version} and {total}.
- `versions` (string): Prior versions in order, or a count for application-managed history. HTML accepts JSON.
- `writing-label` (string, default 'Writing…'): Live status while the application writes.

## JavaScript properties

None.

## Slots

None.

## Parts

- `comparison`: Text of the original and suggested rewrite.
- `toolbar`: Writing actions, work status and version controls.

## Events

- `ki-writing-accept` (CustomEvent<{ value: string }>): The writer accepted a suggestion, which was applied to the editor.
- `ki-writing-action` (CustomEvent<{ id: string; option?: string; value: string; requestId: number }>): The writer requests an action with the current draft, correlation ID and optional choice.
- `ki-writing-reject` (CustomEvent<{ value: string }>): The writer dismissed a suggestion.
- `ki-writing-stop` (CustomEvent<void>): The writer requests cancellation of the current operation.
- `ki-writing-version` (CustomEvent<{ version: number; value?: string }>): Reports the one-based version chosen or requested from the application.

## Methods

- `completeSuggestion(requestId, value)` (Promise<boolean>): Deliver an action result. Returns false if the request no longer belongs to the attached editor and its current draft.

## CSS custom properties

- `--ki-button-sm-padding-inline`: Border-inclusive inline inset at sm (8px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-md)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-card-bg`: Card background. Keep it distinct from the inset media surface. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s1)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-fg`: color used by the card component for foreground. Default: `var(--ki-text-high-em)`.
- `--ki-card-radius`: 16px card corner radius. Increase it for larger cards. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-layout-rule-width`: The width of a hairline rule separating adjacent content. Default: `var(--ki-size-border-hairline)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-outline-low-em`: semantic color for outline low em. Default: onmars `light-dark(rgba(24,22,19,0.1),rgba(255,250,240,0.1))`, material3 `light-dark(#e7e0ec,#36343b)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-textarea-radius`: Medium field corner radius (10px), linked to the component radius scale. Default: onmars `var(--ki-radius-component-md)`, material3 `var(--ki-radius-component-xs)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-family-mono`: semantic font family for typography family mono. Default: `var(--ki-font-family-mono)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
- `--ki-writing-assistant-hairline-color`: Hairline color. Default: `var(--ki-outline-low-em)`.
- `--ki-writing-assistant-original-bg`: Original bg. Default: `var(--ki-surface-s2)`.
- `--ki-writing-assistant-original-fg`: Original fg. Default: `var(--ki-text-high-em)`.
- `--ki-writing-assistant-rewrite-bg`: Rewrite bg. Default: `var(--ki-list-item-selected-bg)`.
- `--ki-writing-assistant-rewrite-fg`: Rewrite fg. Default: `var(--ki-list-item-selected-fg)`.
- `--ki-writing-assistant-toolbar-bg`: Toolbar bg. Default: `var(--ki-card-bg)`.
- `--ki-writing-assistant-toolbar-fg`: Toolbar fg. Default: `var(--ki-card-fg)`.
