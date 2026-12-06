# ki-rich-text-editor

> A form field for writing formatted text with a compact keyboard-accessible toolbar.

## When to use

collect release notes, comments, or descriptions with marks, headings, lists, and links.

## When not to use

collect plain multi-line text (ki-textarea) or an agent prompt (ki-prompt-input).

## Examples

# Using ki-rich-text-editor

Collect a formatted draft and submit Markdown with the form.

```html
<form>
  <ki-rich-text-editor
    label="Release notes"
    name="notes"
    format="markdown"
    placeholder="Summarize the changes…"
    value="## Highlights"
    required
    maxlength="500"
    help-text="Use up to 500 characters."
  ></ki-rich-text-editor>
  <ki-button type="submit">Save draft</ki-button>
</form>
```

Set `format="html"` for sanitized HTML. Pass drafts to the `value` property
and read the property in an `input` listener for live preview. Listen for
`change` to save a draft when the writer leaves the editor.

```js
editor.addEventListener('input', () => {
  preview.srcText = editor.value; // The editor above uses Markdown.
});
```

To offer fewer actions, set `toolbar="bold italic | link | undo redo"`.
Supply a visible label even when you include a placeholder. Use `readonly`
when the draft should still submit and `disabled` to omit it from the form.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-rich-text-editor`: the default, only the tokens ki-rich-text-editor needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `apply-link-label` (string, default 'Apply link'): Text of the action that applies the link.
- `bold-label` (string, default 'Bold'): Accessible label of the bold toggle.
- `bullet-list-label` (string, default 'Bulleted list'): Accessible label of the bulleted list toggle.
- `cancel-link-label` (string, default 'Cancel'): Text of the action that closes the link editor.
- `code-label` (string, default 'Inline code'): Accessible label of the inline code toggle.
- `disabled` (boolean, default false): Prevents all editing, removes focus and omits the value from forms.
- `error-text` (string | undefined): Replaces the default constraint message when an invalid answer is reported.
- `format` ("html" | "markdown", default 'html'): Format used to read, write and submit value. Changing it converts the live draft.
- `heading-label` (string, default 'Heading {level}'): Accessible heading action label. The placeholder {level} is replaced with the heading level.
- `help-text` (string | undefined): Text shown beneath the editor and read as its description.
- `html-label` (string, default 'Value: HTML'): Footer label when the field serializes HTML.
- `italic-label` (string, default 'Italic'): Accessible label of the italic toggle.
- `label` (string, required): Visible label and accessible name of the multiline textbox.
- `link-error-label` (string, default 'Enter an allowed link address.'): Error shown when a link address is unavailable under the URL policy.
- `link-label` (string, default 'Link'): Accessible label of the link action.
- `link-url-label` (string, default 'Link address'): Visible label of the link URL input.
- `markdown-label` (string, default 'Value: Markdown'): Footer label when the field serializes Markdown.
- `maxlength` (number | undefined, minimum 0, maximum 2147483647): Soft maximum measured in UTF-16 code units of plain text, including line breaks. Longer drafts stay editable and fail form validation.
- `maxlength-label` (string, default 'Shorten the text to fit the character limit.'): Validation message for too much text.
- `name` (string | undefined): Key used in form data.
- `ordered-list-label` (string, default 'Numbered list'): Accessible label of the numbered list toggle.
- `paragraph-label` (string, default 'Paragraph'): Accessible label of the paragraph action.
- `placeholder` (string | undefined): Example or hint displayed in an empty editor.
- `quote-label` (string, default 'Quote'): Accessible label of the quote toggle.
- `readonly` (boolean, default false): Keeps content focusable and selectable and submits it without validation.
- `redo-label` (string, default 'Redo'): Accessible label of the redo action.
- `remove-link-label` (string, default 'Remove link'): Text of the action that removes the link.
- `required` (boolean, default false): Requires visible text before submitting the form.
- `required-label` (string, default 'Enter text.'): Required-field validation message.
- `toolbar` (string, default 'bold italic | p h2 ul ol blockquote | link code | undo redo'): Ordered tools (bold, italic, code, p, h1–h6, ul, ol, blockquote, link, undo, redo), separated by spaces or commas. Use | to divide groups or an empty string to hide the toolbar.
- `toolbar-label` (string, default 'Formatting'): Accessible name of the toolbar.
- `undo-label` (string, default 'Undo'): Accessible label of the undo action.
- `value` (string, default ''): Live sanitized document in the selected format. The value attribute supplies the reset default.
- `word-count-label` (string, default '{count} words'): Footer word count template. The placeholder {count} is replaced with the localized count.
- `word-count-singular-label` (string, default '{count} word'): Singular footer word count template. The placeholder {count} is replaced with the localized count.

## Slots

None.

## Parts

- `editor`: Multiline editing surface.
- `error`: Live validation error beneath the field.
- `field`: Editor frame.
- `footer`: Active value format and word count.
- `help`: Instruction beneath the field.
- `label`: Visible field label.
- `link-editor`: Inline link destination controls.
- `toolbar`: Formatting toolbar.

## Events

- `input` (Event): Bubbles after a user edit with the current value already available.
- `change` (Event): Bubbles when focus leaves the editor after a user edit.

## Methods

None.

## CSS custom properties

- `--ki-button-font-weight`: font weight used by the button component for font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-button-primary-active-overlay`: Pressed overlay on primary buttons. Use a stronger wash than hover so pressing stays visible with reduced motion. Default: `var(--ki-state-layer-pressed)`.
- `--ki-button-primary-neutral-active-bg`: Fill of a pressed primary neutral button. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-hover-bg`: Fill of the neutral primary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-primary-med-em-hover)`, material3 `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-rest-bg`: Resting fill of the neutral primary button. Uses the brand color by default. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-rest-fg`: color used by the button component for primary neutral rest foreground. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-disabled-bg`: color used by the button component for quaternary neutral disabled background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-disabled-fg`: Disabled text color of the neutral quaternary button. The color alone signals the disabled state. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-text-muted)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-quaternary-neutral-rest-bg`: color used by the button component for quaternary neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-rest-fg`: Neutral quaternary button text color at rest. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-sm-font-size`: dimension used by the button component for sm font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-icon-size`: dimension used by the button component for sm icon size. Default: `var(--ki-space-3xl)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-toggle-selected-radius`: Pill shape for a selected text toggle button. Default: `var(--ki-radius-round)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-divider-color`: Divider color, shared with list separators by default. Default: onmars `var(--ki-outline-base-em)`, material3 `var(--ki-outline-med-em)`.
- `--ki-divider-thickness`: 1px thickness of the divider rule. Default: `var(--ki-size-border-hairline)`.
- `--ki-effect-component-no-backdrop-filter`: An unadorned surface applies no backdrop filter. Default: `none`.
- `--ki-icon-button-quaternary-selected-bg`: Background of the selected quaternary icon button toggle. Default: `var(--ki-surface-primary-high-em)`.
- `--ki-icon-button-quaternary-selected-fg`: Foreground of the selected quaternary icon button toggle. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-input-border-width`: 1px field border. Keep its color visible against the surrounding surface. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-xxs)`.
- `--ki-input-font-size`: dimension used by the input component for font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-input-font-size-touch`: dimension used by the input component for the text a person types under a coarse primary pointer: 16px, under which Safari on iOS zooms the page into the focused field (spec 048). The onmars type scale has no 16px step. Default: onmars `var(--ki-space-3xl)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-input-font-weight`: font weight used by the input component for font weight. Default: `var(--ki-typography-weight-body-normal)`.
- `--ki-input-hover-border`: color used by the input component for hover border. Default: `var(--ki-outline-control-hover)`.
- `--ki-input-line-height`: dimension used by the input component for line height. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-input-rest-bg`: Resting field fill. It separates the input area from the page. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-s1)`.
- `--ki-input-rest-border`: color used by the input component for rest border. Default: `var(--ki-outline-control)`.
- `--ki-input-rest-fg`: color used by the input component for rest foreground. Default: `var(--ki-text-high-em)`.
- `--ki-layout-spacing-19xl`: The 19xl spacing step for a stack or grid gap. Default: `var(--ki-space-19xl)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-4xl`: The 4xl spacing step for a stack or grid gap. Default: `var(--ki-space-4xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-touch-target`: Minimum target dimension for navigation controls on a coarse pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-link-fg`: Accent ink for primary links. Default: `var(--ki-text-primary-high-em)`.
- `--ki-link-hover-fg`: Primary hover ink. Defaults to the resting ink. Default: `inherit`.
- `--ki-markdown-inline-code-bg`: Solid backing of an inline code span. Default: `var(--ki-surface-s2)`.
- `--ki-markdown-inline-code-fg`: Ink for source within an inline code span. Default: `var(--ki-text-high-em)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-rich-text-editor-divider-color`: Toolbar and footer rule. Default: `var(--ki-outline-low-em)`.
- `--ki-rich-text-editor-editable-min-size`: Minimum editor body height. Default: `var(--ki-layout-spacing-24xl)`.
- `--ki-rich-text-editor-inline-code-radius`: Inline code corner. Default: `var(--ki-radius-component-xxs)`.
- `--ki-rich-text-editor-quote-divider-color`: Quote rule. Default: `var(--ki-outline-control)`.
- `--ki-rich-text-editor-radius`: Editor frame corner. Default: `var(--ki-textarea-radius)`.
- `--ki-rich-text-editor-rest-bg`: Resting fill. Default: `var(--ki-textarea-rest-bg)`.
- `--ki-rich-text-editor-rest-border`: Resting frame outline. Default: `var(--ki-textarea-rest-border)`.
- `--ki-rich-text-editor-rest-fg`: Resting text ink. Default: `var(--ki-textarea-rest-fg)`.
- `--ki-surface-hover-overlay`: semantic color for surface hover overlay. Default: onmars `light-dark(var(--ki-color-white-5),var(--ki-color-black-5))`, material3 `light-dark(rgba(29,27,32,0.08),var(--ki-color-white-8))`.
- `--ki-surface-image-none`: An unadorned surface has no background image. Default: `none`.
- `--ki-surface-transparent`: Transparent surface backing for a background image that carries its own opacity. Default: `var(--ki-color-transparent-black)`.
- `--ki-text-danger-high-em`: semantic color for text danger high em. Default: onmars `light-dark(#c21a45,var(--ki-color-danger-300))`, material3 `light-dark(#8c1d18,#f2b8b5)`.
- `--ki-text-supporting`: Supporting text of an enabled control: field labels, placeholders, list secondary lines, quiet button labels and unselected tabs. A role, distinct from the med-em emphasis step it resolves to, so a mode can strengthen enabled supporting text without touching the disabled ink that also draws from med-em (directly, or through text.muted). Default: `var(--ki-text-med-em)`.
- `--ki-textarea-border-width`: 1px field border. Keep its color visible against the surrounding surface. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-xxs)`.
- `--ki-textarea-disabled-bg`: Muted fill of the disabled field. Default: `var(--ki-surface-disabled-base-em)`.
- `--ki-textarea-disabled-border`: color used by the textarea component for disabled border. Default: `var(--ki-outline-med-em)`.
- `--ki-textarea-disabled-fg`: color used by the textarea component for disabled foreground. Default: `var(--ki-text-base-em)`.
- `--ki-textarea-disabled-label-fg`: color used by the textarea component for disabled label foreground. Default: `var(--ki-text-base-em)`.
- `--ki-textarea-disabled-placeholder-fg`: color used by the textarea component for disabled placeholder foreground. Default: `var(--ki-text-base-em)`.
- `--ki-textarea-focus-ring-color`: color used by the textarea component for focus ring color. Default: `var(--ki-focus-ring-color)`.
- `--ki-textarea-focus-ring-offset`: dimension used by the textarea component for focus ring offset. Default: `var(--ki-focus-ring-offset)`.
- `--ki-textarea-focus-ring-shadow`: 3px focus glow. Pair it with the opaque focus indicator. Default: `var(--ki-focus-primary)`.
- `--ki-textarea-focus-ring-width`: dimension used by the textarea component for focus ring width. Default: `var(--ki-focus-ring-width)`.
- `--ki-textarea-font-size`: dimension used by the textarea component for font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-textarea-font-size-touch`: dimension used by the textarea component for the text a person types under a coarse primary pointer: 16px, under which Safari on iOS zooms the page into the focused field (spec 048). The onmars type scale has no 16px step. Default: onmars `var(--ki-space-3xl)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-textarea-font-weight`: font weight used by the textarea component for font weight. Default: `var(--ki-typography-weight-body-normal)`.
- `--ki-textarea-hover-border`: color used by the textarea component for hover border. Default: `var(--ki-outline-control-hover)`.
- `--ki-textarea-invalid-bg`: Fill of the invalid field. The ring and message carry the error cue. Default: onmars `var(--ki-surface-s0)`, material3 `var(--ki-surface-danger-base-em)`.
- `--ki-textarea-invalid-border`: color used by the textarea component for invalid border. Default: `var(--ki-outline-danger-high-em)`.
- `--ki-textarea-invalid-fg`: color used by the textarea component for invalid foreground. Default: `var(--ki-text-high-em)`.
- `--ki-textarea-invalid-label-fg`: Field label color when invalid. Default: onmars `var(--ki-text-supporting)`, material3 `var(--ki-text-danger-high-em)`.
- `--ki-textarea-label-font-size`: Label font size (13px). Default: onmars `var(--ki-typography-size-body-1)`, material3 `var(--ki-typography-size-caption-2)`.
- `--ki-textarea-label-font-weight`: font weight used by the textarea component for label font weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-textarea-label-gap`: dimension used by the textarea component for label gap. Default: `var(--ki-space-xs)`.
- `--ki-textarea-label-line-height`: Label line height (20px). Default: onmars `var(--ki-typography-line-height-para)`, material3 `var(--ki-typography-line-height-caption-2)`.
- `--ki-textarea-label-padding-inline`: 2px inline label inset, aligning the text with the field edge. Default: `var(--ki-space-xxs)`.
- `--ki-textarea-line-height`: dimension used by the textarea component for line height. Default: `var(--ki-typography-line-height-body-1)`.
- `--ki-textarea-readonly-bg`: color used by the textarea component for readonly background. Default: `var(--ki-surface-s0)`.
- `--ki-textarea-readonly-border`: color used by the textarea component for readonly border. Default: `var(--ki-outline-control)`.
- `--ki-textarea-readonly-fg`: color used by the textarea component for readonly foreground. Default: `var(--ki-text-high-em)`.
- `--ki-textarea-rest-label-fg`: Field label color at rest. Default: `var(--ki-text-supporting)`.
- `--ki-textarea-rest-placeholder-fg`: Placeholder color while the field is at rest. Keep at least 4.5:1 contrast with the field fill. Default: `var(--ki-text-supporting)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-family-mono`: semantic font family for typography family mono. Default: `var(--ki-font-family-mono)`.
- `--ki-typography-line-height-body-2`: semantic dimension for typography line height body 2. Default: `var(--ki-font-line-height-body-2)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-line-height-title-2`: semantic dimension for typography line height title 2. Default: `var(--ki-font-line-height-title-2)`.
- `--ki-typography-size-body-2`: semantic dimension for typography size body 2. Default: `var(--ki-font-size-body-2)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-size-title-2`: semantic dimension for typography size title 2. Default: `var(--ki-font-size-title-2)`.
- `--ki-typography-weight-body-bold`: semantic font weight for typography weight body bold. Default: `var(--ki-font-weight-body-bold)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
