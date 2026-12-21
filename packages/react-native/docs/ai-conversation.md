# Conversation composites

Pass the generated conversation and button groups to `KimenThemeProvider`.
Place `KiConversation` inside a bounded view with chronological children.
Set `stickToBottom` to follow growing content. Readers in scrollback can
return using the Jump to latest action. Place the composer outside the transcript.

```tsx
<View style={{ flex: 1 }}>
  <KiConversation label="Project chat" stickToBottom>
    <KiMessage messageRole="user">What changed?</KiMessage>
    <KiMessage author="Ava said">The release is ready.</KiMessage>
  </KiConversation>
  <KiPromptInput label="Message Ava" onKiSubmit={send} />
</View>
```

The jump keeps the transcript height and follows the device motion preference.
Its label, bottom offset and shadow can be provided by the host and theme.

## History

`KiConversationList` uses the conversation-list, menu, menu-item, button and spinner groups. Add the input group when search is enabled.
Supply items with a stable `id`, a title and an update timestamp. Use
`current` to identify the open conversation. The row announces that state in
words through the localized `currentLabel` template.

The history asks the host to open, create, rename, pin or delete a conversation.
Update the items after accepting a request. The row menu and delete confirmation
use platform focus and dismissal. Set `readOnly` to hide management controls.

## Messages

`KiMessage` reads the conversation theme group. Supply plain text or authored
native content. For example, an application can pass a React Native `Text`
tree with inline formatting. The native Markdown renderer is a separate lot.

Use `messageActions` with `actionsLabel` to bind localized regenerate, good
and bad actions. Use the `actions` slot for custom controls. Earlier replies
with a toolbar show a named disclosure. The host chooses the displayed branch
by updating `branchIndex` after a branch request. Message arrivals and
completed streams announce the author and text inside a transcript. Native
text inside views is included. Supply `announcementText` when a custom
component renders content the transcript cannot read from its children.

The conversation theme can layer a `NativeGradient` over the user message fill
with `ki-message-user-bg-image`. Increased Contrast and Reduce Transparency
use the bubble fill color.

## Composer

Provide the prompt-input token group. Give the editor a visible or accessible
name and use `onKiSubmit` to send its text, portable files and mention tokens.
Use `defaultValue` for resettable uncontrolled text, or pass `value` with
`onInput` for a controlled draft. Inside `KiForm`, the named field contributes
the draft text. File metadata and structured mentions are sent by the composer.

Supply `pickAttachments` to open the application's document picker. Resolve
with descriptors carrying a URI, name, optional MIME type and the size in
bytes. Return an empty list on cancellation. The composer checks the declared
type, file count and byte limit, and reports rejected files beside the draft.
A bounded size requires every source to provide the byte count.

The host can also forward files from its platform drop and paste handlers.
Pass a ref created with `useRef<KiPromptInputAttachmentController>(null)` as
`attachmentRef`, then call `attachmentRef.current?.addAttachments(files)`
with descriptors from the handler. All sources share the same attachment
list, count limit, and validation.

Use `onKiSuggest` to return mention or command suggestions and the `tools`
slot for application actions such as model choice or voice input. The host
owns the surrounding screen's software keyboard avoidance and audio capture.
The editor grows with its content up to the themed maximum. The native
keyboard submit action follows `submitOn`; modifier mode uses the visible
Send action and lets the editor insert newlines.

Give messages stable React keys when inserting, removing or reordering them.
The transcript announces new completed messages and streaming completions even
when their cells are off screen. Opening a transcript leaves existing history silent.

### History links and metadata

Pass an `href` on a typed `KiConversationList` item to expose a link. The
theme provider's `onNavigate` handles relative destinations. Absolute
HTTP(S) destinations use React Native Linking. The selected row retains
its localized current-page name. Rows without destinations and relative
rows without a router use buttons that call `onKiOpenConversation`.
Optional `metadata` is host-formatted text shown
beneath the title and included in the accessible row name.
