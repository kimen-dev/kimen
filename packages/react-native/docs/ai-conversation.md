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

`KiConversationList` uses the conversation-list, menu and menu-item groups.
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
completed streams announce the author and text inside a transcript.
