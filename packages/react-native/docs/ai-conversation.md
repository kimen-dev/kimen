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
