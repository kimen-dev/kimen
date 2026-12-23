# ki-prompt-input

> A multiline assistant composer with local file attachments and send and stop requests.

## When to use

Compose a message to an assistant, optionally attach local files, and let people interrupt the assistant's response.

## When not to use

Ordinary multiline form input without a send or stop interaction (`ki-textarea`), file uploads, or rich text editing.

## Examples

# PromptInput examples

Use a composer when a person can send a message to an assistant and stop its response. Provide a `label` even when there is a placeholder.

## Text and attachments

```html
<ki-prompt-input
  label="Message Kimen Assistant"
  placeholder="Ask anything, or drop a file"
  accept=".csv,.pdf,image/*"
  max-files="5"
  max-size="5000000"
></ki-prompt-input>
```

The file picker, drop area and clipboard share the same checks. `max-size` is the number of bytes allowed per file. An empty `accept` hides the attachment UI. The host receives a `ki-submit` event with `detail.text` and `detail.files`.

## Model selection and keyboard shortcuts

```html
<ki-prompt-input label="Message assistant" submit-on="mod-enter">
  <select slot="tools" aria-label="Assistant model">
    <option value="standard">Standard</option>
    <option value="careful">Careful</option>
  </select>
</ki-prompt-input>
```

In modifier mode, Control+Enter and Command+Enter send. Shift+Enter always inserts a newline. A model picker built with a menu can use the same slot. Read model selection from that control when handling `ki-submit`.

The application sets `status` to `submitted` while awaiting a response and to `streaming` when output begins. It handles `ki-stop` and sets `status` to `idle` when the response ends or stops.

## Context above the field

```html
<ki-prompt-input label="Message Kimen Assistant" placeholder="Ask about the selection">
  <div slot="top" role="group" aria-label="Context">
    <ki-chip>In: Part II</ki-chip>
  </div>
  <q slot="top">The passage the person selected.</q>
</ki-prompt-input>
```

The `top` slot sits inside the composer, above the attachment list and the text field, and is hidden while empty. It has no role of its own, so give its content a name, as the labelled group does here. Files dropped or pasted still attach. A disabled composer makes the slot inert.

## A waiting bar while the assistant answers

```html
<ki-prompt-input
  label="Message Kimen Assistant"
  busy-layout="bar"
  status="submitted"
></ki-prompt-input>
```

By default the field stays in place while a response is pending. With `busy-layout="bar"`, `submitted` and `streaming` hide the field, the attachment list, Attach files and the tools, and leave a bar with the status (`busy-message`, "Thinking…" by default) and Stop. The draft and any attachments are kept. Focus moves to Stop when the field hides with focus inside it, and returns to the field when the response ends. The `busy` part styles the bar. Files dropped while the bar is shown are not accepted.

## Mentions and commands

Typing `@` or `/` at the start of a word requests suggestions from the application through `ki-suggest`. Call `event.detail.respond(matches)` with items that have an `id`, `kind` and `label`. Items can also have a `group`. The current request owns its results. Responses to superseded queries are ignored.

Use the arrow keys to move through suggestions, Enter to insert, and Escape to close the list. An inserted mention is one editing unit. The string `value` and native form data contain the plain draft. When the draft contains mentions, `ki-submit` includes them in its `tokens` array in draft order.

Set the `triggers` property to replace the defaults, or pass a JSON array in the `triggers` attribute. Provide an empty array to turn off suggestions.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-prompt-input`: the default, only the tokens ki-prompt-input needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `accept` (string | undefined, default ''): Comma-separated extensions or MIME types. Empty hides the attachment surface.
- `attach-label` (string, default 'Attach files'): Accessible name of the file picker button.
- `attachments-label` (string, default 'Attachments'): Accessible name of the attachment list.
- `busy-layout` ("bar" | "field" | undefined, default 'field'): What replaces the field while a response is pending. The default keeps the field in place. The bar layout hides the field, the attachments and the tools, and leaves the status and Stop.
- `busy-message` (string | undefined, default 'Thinking…'): Visible polite status in the bar layout while a response is pending.
- `command-label` (string, default 'Command'): Name of the default / suggestion list.
- `disabled` (boolean, default false): Excludes the composer from interaction and native form data.
- `file-count-message` (string, default '{name} exceeds the maximum number of attachments.'): Localized count rejection. The {name} marker is replaced with the file name.
- `file-size-message` (string, default '{name} exceeds the file size limit.'): Localized size rejection. The {name} marker is replaced with the file name.
- `file-type-message` (string, default '{name} has an unsupported file type.'): Localized type rejection. The {name} marker is replaced with the file name.
- `label` (string, required): Required accessible name of the text field. Supply it even with a placeholder.
- `max-files` (number | undefined): Maximum count of attached files. Omit for no count limit.
- `max-size` (number | undefined): Maximum attachment size in bytes per file. Omit for no size limit.
- `mention-added-label` (string, default 'Inserted {label}'): Polite insertion announcement. {label} is replaced with the inserted mention.
- `mention-keys-label` (string, default '↑ ↓ to navigate · Enter to insert · Esc to close'): Instruction below the suggestion list.
- `mention-label` (string, default 'Mention'): Name of the default @ suggestion list.
- `mention-removed-label` (string, default 'Removed {label}'): Polite removal announcement. {label} is replaced with the removed mention.
- `mention-results-label` (string, default '{list} suggestions available'): Polite announcement that the editor has suggestions. {list} is the list name.
- `name` (string | undefined): Optional key for the text in native form data. Files are carried by ki-submit.
- `placeholder` (string | undefined): Hint displayed while the text field is empty.
- `remove-label` (string, default 'Remove'): Prefix of an attachment's remove button name, followed by the file name.
- `send-label` (string, default 'Send'): Accessible name of the Send button.
- `status` ("idle" | "streaming" | "submitted" | undefined, default 'idle'): Application-owned request state. Only idle can send; streaming exposes Stop.
- `stop-label` (string, default 'Stop generating'): Accessible name of the Stop button.
- `submit-on` ("enter" | "mod-enter", default 'enter'): Send with Enter or with Control/Command+Enter. Shift+Enter always adds a line.
- `triggers` (string | undefined): JSON array of trigger definitions for HTML and declarative surfaces.
- `value` (string | undefined, default ''): Current draft text; the value attribute provides the form reset default.
- `writing-message` (string, default 'Writing…'): Visible polite status while the assistant streams.

## JavaScript properties

- `triggers` (readonly KiPromptMentionTrigger[]): Mention triggers. Omit for @ and /, or set an empty array to disable suggestions.

## Slots

- `attachments`: Supplemental list items, visible when accept is set. Composer-managed files appear in the same list and alone contribute to ki-submit.
- `tools`: Application-owned toolbar controls, such as a model-picker trigger. Use non-submitting controls.
- `top`: Context above the field inside the composer, such as context chips or a quoted passage. It sits before the attachment list and the text field in reading order and has no role of its own: give its content its own accessible name, for example a labelled list. Drops and pastes still attach files, and a disabled composer makes it inert.

## Parts

- `actions`: The toolbar with attachment, tool and message actions.
- `attach`: The native file-picker button.
- `attachments`: The labelled attachment list.
- `busy`: Also set on the toolbar while the bar layout replaces the field, which leaves only the status and Stop.
- `feedback`: The polite announcement for rejected attachments.
- `field`: The painted composer enclosure.
- `send`: The native Send button.
- `status`: The polite announcement for the streaming state.
- `stop`: The native Stop button, visible while streaming.
- `suggestion`: One mention choice.
- `suggestions`: Anchored listbox of matching mentions and commands.
- `textarea`: The native growing text control.
- `token`: The highlighted span marking a mention in the draft.
- `tools`: The container for the tools slot.
- `top`: The container for the top slot, hidden while the slot is empty.

## Events

- `ki-stop` (CustomEvent<void>): Requests that the application stop its streaming response.
- `ki-submit` (CustomEvent<KiPromptInputSubmitDetail>): Requests a send with text, accepted files and any inserted tokens.
- `ki-suggest` (CustomEvent<KiPromptSuggestDetail>): Requests host suggestions at the current caret. Call detail.respond with the matches.

## Methods

None.

## Other CSS custom properties

- `--ki-button-ghost-neutral-active-bg`: Fill of a pressed ghost neutral button. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-button-ghost-neutral-hover-bg`: color used by the button component for ghost neutral hover background. Default: `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-ghost-neutral-hover-fg`: color used by the button component for ghost neutral hover foreground. Default: onmars `var(--ki-text-primary-on-primary-light)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-ghost-neutral-rest-bg`: color used by the button component for ghost neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-ghost-neutral-rest-fg`: color used by the button component for ghost neutral rest foreground. Default: `var(--ki-text-primary-high-em)`.
- `--ki-button-primary-neutral-active-bg`: Fill of a pressed primary neutral button. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-disabled-bg`: Disabled neutral primary fill. Pair with the disabled foreground for readable text. Default: `var(--ki-surface-disabled-low-em)`.
- `--ki-button-primary-neutral-disabled-border`: color used by the button component for primary neutral disabled border. Default: `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-disabled-fg`: Disabled neutral primary text color. Pair with the disabled background for readable text. Default: `var(--ki-text-muted)`.
- `--ki-button-primary-neutral-hover-bg`: Fill of the neutral primary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-primary-med-em-hover)`, material3 `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-hover-fg`: color used by the button component for primary neutral hover foreground. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-button-primary-neutral-rest-bg`: Resting fill of the neutral primary button. Uses the brand color by default. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-rest-border`: Top and inline border color of the neutral primary button at rest. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-rest-fg`: color used by the button component for primary neutral rest foreground. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-active-fg`: Ink of a pressed quaternary neutral button. Default: onmars `var(--ki-text-supporting)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-quaternary-neutral-hover-fg`: Neutral quaternary button text color on hover. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-neutral-rest-bg`: color used by the button component for quaternary neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-rest-border`: Border color of the quaternary neutral button at rest. Transparent by default. Default: onmars `var(--ki-outline-none)`, material3 `var(--ki-outline-primary-med-em)`.
- `--ki-button-quaternary-neutral-rest-fg`: Neutral quaternary button text color at rest. Default: onmars `var(--ki-text-supporting)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-secondary-neutral-active-bg`: Fill of a pressed secondary neutral button. Default: `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-hover-bg`: Fill of the neutral secondary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-special-light-s2-dark-s3)`, material3 `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-hover-fg`: Neutral secondary button text color on hover. Default: `var(--ki-text-high-em)`.
- `--ki-button-secondary-neutral-rest-bg`: Resting fill of the neutral secondary button. Onmars v2 uses white. Default: `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-rest-border`: Top and inline border color of the neutral secondary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-neutral-rest-fg`: Neutral secondary button text color at rest. Default: `var(--ki-text-high-em)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-combobox-option-active-bg`: Fill for the active option. Default: `var(--ki-surface-s2)`.
- `--ki-combobox-option-active-fg`: Text on the active option. Default: `var(--ki-text-high-em)`.
- `--ki-control-size-sm`: Small control track height, 32 CSS px at the default root size. Default: `var(--ki-space-10xl)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-icon-button-sm-icon-size`: Icon size at size sm (18px). Default: `var(--ki-space-4xl)`.
- `--ki-input-disabled-bg`: color used by the input component for disabled background. Default: `var(--ki-surface-disabled-base-em)`.
- `--ki-input-disabled-border`: color used by the input component for disabled border. Default: `var(--ki-outline-low-em)`.
- `--ki-input-disabled-fg`: Text color of the disabled field. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-outline-strong)`.
- `--ki-input-disabled-placeholder-fg`: color used by the input component for disabled placeholder foreground. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-outline-strong)`.
- `--ki-input-font-size`: dimension used by the input component for font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-input-font-size-touch`: dimension used by the input component for the text a person types under a coarse primary pointer: 16px, under which Safari on iOS zooms the page into the focused field. The onmars type scale has no 16px step. Default: onmars `var(--ki-space-3xl)`, material3 `var(--ki-typography-size-body-2)`.
- `--ki-menu-bg`: Base fill of the popup surface. Default: `var(--ki-surface-raised)`.
- `--ki-menu-border`: Popup edge and the filter divider. Default: `var(--ki-outline-low-em)`.
- `--ki-menu-border-width`: Thickness of menu border and dividers. Default: `var(--ki-menu-layout-edge-width)`.
- `--ki-menu-fg`: Text over the popup surface. Default: `var(--ki-text-high-em)`.
- `--ki-menu-item-height`: Default action row minimum height. Default: `var(--ki-menu-layout-row-min)`.
- `--ki-menu-item-hover-bg`: Background behind hovered or keyboard-focused actions. Default: `var(--ki-surface-s3)`.
- `--ki-menu-item-hover-fg`: Foreground for hovered or keyboard-focused actions. Default: `var(--ki-text-high-em)`.
- `--ki-menu-item-radius`: Action row corner radius. Default: `var(--ki-menu-layout-row-radius)`.
- `--ki-menu-padding`: Space inside the popup. Default: `var(--ki-menu-layout-surface-padding)`.
- `--ki-menu-radius`: Popup corner radius. Default: `var(--ki-menu-layout-surface-radius)`.
- `--ki-menu-shadow`: Popup elevation shadow. Default: `var(--ki-elevation-e3)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-popover-max-width`: Maximum inline size of a small anchored surface. Default: `var(--ki-anchored-surface-max-width)`.
- `--ki-prompt-input-action-gap`: Default spacing between attachments and toolbar controls. Default: `var(--ki-space-sm)`.
- `--ki-prompt-input-action-radius`: Corner of the composer primary and secondary actions. Default: `var(--ki-button-sm-radius)`.
- `--ki-prompt-input-backdrop-filter`: Optional whole backdrop filter behind the composer. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-prompt-input-bg`: Raised surface behind the prompt composer. Default: `var(--ki-surface-s1)`.
- `--ki-prompt-input-bg-image`: Optional background image painted above the composer surface. Default: `var(--ki-surface-image-none)`.
- `--ki-prompt-input-border`: Outline around the composer. Default: `var(--ki-outline-control)`.
- `--ki-prompt-input-border-width`: Outline thickness around the composer. Default: `var(--ki-control-multiline-border-width)`.
- `--ki-prompt-input-editor-padding-block`: Block inset for the native text field and its sizer. Default: `var(--ki-space-xs)`.
- `--ki-prompt-input-editor-padding-inline`: Inline inset for the native text field and its sizer. Default: `var(--ki-space-md)`.
- `--ki-prompt-input-feedback-bg`: Surface immediately behind attachment rejection text. Default: `var(--ki-surface-s1)`.
- `--ki-prompt-input-feedback-fg`: Attachment rejection text on the composer surface. Default: `var(--ki-text-danger-high-em)`.
- `--ki-prompt-input-fg`: Draft text on the composer surface. Default: `var(--ki-text-high-em)`.
- `--ki-prompt-input-max-height`: Maximum height of the draft before the textarea scrolls. Default: `var(--ki-control-multiline-max-size)`.
- `--ki-prompt-input-min-height`: Minimum height of the editable draft. Default: `var(--ki-control-multiline-min-size)`.
- `--ki-prompt-input-padding`: Inset and spacing between rows in the composer. Default: `var(--ki-space-md)`.
- `--ki-prompt-input-placeholder-fg`: Placeholder and writing status on the composer surface. Default: `var(--ki-text-supporting)`.
- `--ki-prompt-input-radius`: Corner radius of the composer surface. Default: onmars `var(--ki-corner-panel)`, material3 `var(--ki-radius-big-component-xs)`.
- `--ki-prompt-input-send-active-bg`: Send action active bg. Default: `var(--ki-button-primary-neutral-active-bg)`.
- `--ki-prompt-input-send-active-fg`: Send action active fg. Default: `var(--ki-button-primary-neutral-active-fg)`.
- `--ki-prompt-input-send-disabled-bg`: Send action disabled bg. Default: `var(--ki-button-primary-neutral-disabled-bg)`.
- `--ki-prompt-input-send-disabled-border`: Send action disabled border. Default: `var(--ki-button-primary-neutral-disabled-border)`.
- `--ki-prompt-input-send-disabled-fg`: Send action disabled fg. Default: `var(--ki-button-primary-neutral-disabled-fg)`.
- `--ki-prompt-input-send-rest-bg`: Send action rest bg. Default: `var(--ki-button-primary-neutral-rest-bg)`.
- `--ki-prompt-input-send-rest-border`: Send action rest border. Default: `var(--ki-button-primary-neutral-rest-border)`.
- `--ki-prompt-input-send-rest-fg`: Send action rest fg. Default: `var(--ki-button-primary-neutral-rest-fg)`.
- `--ki-prompt-input-stop-active-bg`: Stop action active bg. Default: `var(--ki-button-secondary-neutral-active-bg)`.
- `--ki-prompt-input-stop-active-fg`: Stop action active fg. Default: `var(--ki-button-secondary-neutral-active-fg)`.
- `--ki-prompt-input-stop-disabled-bg`: Stop action disabled bg. Default: `var(--ki-button-secondary-neutral-disabled-bg)`.
- `--ki-prompt-input-stop-disabled-border`: Stop action disabled border. Default: `var(--ki-button-secondary-neutral-disabled-border)`.
- `--ki-prompt-input-stop-disabled-fg`: Stop action disabled fg. Default: `var(--ki-button-secondary-neutral-disabled-fg)`.
- `--ki-prompt-input-stop-rest-bg`: Stop action rest bg. Default: `var(--ki-button-secondary-neutral-rest-bg)`.
- `--ki-prompt-input-stop-rest-border`: Stop action rest border. Default: `var(--ki-button-secondary-neutral-rest-border)`.
- `--ki-prompt-input-stop-rest-fg`: Stop action rest fg. Default: `var(--ki-button-secondary-neutral-rest-fg)`.
- `--ki-prompt-input-token-bg`: Fill behind an inserted mention. Default: `var(--ki-surface-s2)`.
- `--ki-prompt-input-token-outline`: Outline of an inserted command. Default: `var(--ki-outline-control)`.
- `--ki-spacing-action-gap`: Gap between distinct actions in a horizontal group. Default: `var(--ki-space-md)`.
- `--ki-spacing-action-inset`: Interior space at the edge of an action surface or divider. Default: `var(--ki-space-xs)`.
- `--ki-spacing-floating-surface-max-block`: Maximum block size of a compact floating surface before it scrolls. Default: `var(--ki-size-surface-xs)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-2`: semantic dimension for typography line height body 2. Default: `var(--ki-font-line-height-body-2)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-body-2`: semantic dimension for typography size body 2. Default: `var(--ki-font-size-body-2)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.

## CSS custom properties by variant and state

| Variant | Tone | State | Token | Default | Description |
| --- | --- | --- | --- | --- | --- |
| — | — | disabled | `--ki-prompt-input-disabled-slot-opacity` | `var(--ki-data-graphic-dim-opacity)` | Opacity of the application's slotted controls in a disabled composer. |
| — | — | focus | `--ki-prompt-input-focus-ring-color` | `var(--ki-focus-ring-color)` | Outline color of the focused composer. |
| — | — | focus | `--ki-prompt-input-focus-ring-offset` | `var(--ki-focus-ring-offset)` | Outline offset of the focused composer. |
| — | — | focus | `--ki-prompt-input-focus-ring-shadow` | `var(--ki-focus-primary)` | Glow behind the focused composer outline. |
| — | — | focus | `--ki-prompt-input-focus-ring-width` | `var(--ki-focus-ring-width)` | Outline width of the focused composer. |
