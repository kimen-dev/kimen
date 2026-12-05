---
'@kimen/react-native': minor
---

- Reserve supplied pagination slots and restore generated controls when no slot is present.
- Add `usePaginationSlotPresence` for custom slots that manage their own authored actions.
- Announce new timeline entries inside native modal surfaces and through custom summary hosts.
- Keep nested action text out of trailing list button names and give progress indicators passive accessibility semantics.
- Keep the prompt composer width stable as the draft wraps.
- Keep ordinary message text literal. Compose Markdown explicitly and announce its readable text when replies finish.
- Localize spoken task states in Markdown with `taskCheckedLabel` and `taskUncheckedLabel`.
- Use `KiMessage announcement` for custom reply content and `KiConversation replyAnnouncementLabel` to localize the generic reply notice.
- Use authored captions to name `KiChip` and `KiOption` content, with explicit `label` and `accessibilityLabel` overrides.
- Let native `KiCopyButton` take an explicit `accessibilityLabel` and preserve its default name for textless captions.
- Add `KiListItemAction` to claim disabled touches for composed actions within a linked native row.
- Keep all trailing taps out of linked-row navigation and retain the state of action captions during disablement.
- Retain empty-valued picker choices, use wrapped suggestion captions for speech, and let React Native name custom tab captions.
- Preserve delayed empty-choice echoes and focused list targets across slot changes. Keep blank picker choices and separate Card title paragraphs in the spoken name.
- Keep an echoed empty Combobox choice through option reloads and preserve the linked row’s 44 dp target across caption wrapper changes.
- Keep linked captions mounted across secondary actions and retain named picker results and removal actions when captions are empty or hidden.
