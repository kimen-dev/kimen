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
  <ul slot="top" aria-label="Context">
    <li><ki-chip>In: Part II</ki-chip></li>
  </ul>
  <q slot="top">The passage the person selected.</q>
</ki-prompt-input>
```

The `top` slot sits inside the composer, above the attachment list and the text field, and is hidden while empty. It has no role of its own, so give its content a name, as the labelled list does here. Files dropped or pasted still attach. A disabled composer makes the slot inert.

## A waiting bar while the assistant answers

```html
<ki-prompt-input
  label="Message Kimen Assistant"
  busy-layout="bar"
  status="submitted"
  value="Next message"
></ki-prompt-input>
```

By default the field stays in place while a response is pending. With `busy-layout="bar"`, `submitted` and `streaming` hide the field, the attachment list, Attach files and the tools, and leave a bar with the status (`busy-message`, "Thinking…" by default) and Stop. The draft and any attachments are kept. Focus moves to Stop when the field hides with focus inside it, and returns to the field when the response ends. The `busy` part styles the bar. Files dropped while the bar is shown are not accepted.

## Mentions and commands

Typing `@` or `/` at the start of a word requests suggestions from the application through `ki-suggest`. Call `event.detail.respond(matches)` with items that have an `id`, `kind` and `label`. Items can also have a `group`. The current request owns its results. Responses to superseded queries are ignored.

Use the arrow keys to move through suggestions, Enter to insert, and Escape to close the list. An inserted mention is one editing unit. The string `value` and native form data contain the plain draft. When the draft contains mentions, `ki-submit` includes them in its `tokens` array in draft order.

Set the `triggers` property to replace the defaults, or pass a JSON array in the `triggers` attribute. Provide an empty array to turn off suggestions.
