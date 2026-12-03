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
