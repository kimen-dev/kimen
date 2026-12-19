# ki-conversation-list

> Searchable, date-grouped conversation history with item management.

## When to use

Let people find and reopen previous assistant conversations.

## When not to use

Display messages in a conversation or app-wide destinations.

## Examples

# Using ki-conversation-list

Find and manage previous assistant conversations.

Set `current` to the open conversation ID and replace the `items` array when the application changes history. Dates use the local calendar. Search matches conversation titles. Press Enter to save an inline title change or Escape to cancel. Deletion requires a second, explicit choice.

```html
<ki-conversation-list label="Chats" current="release" searchable items='[{"id":"release","title":"Release notes","updated":"2026-11-30T12:00:00Z","pinned":true},{"id":"chart","title":"Chart review","updated":"2026-11-29T12:00:00Z","running":true}]'></ki-conversation-list>
```

Set `href` on a typed item to make the row a link. Use `metadata` for optional plain text such as a date and author. Host code can merge another page by ID into the array. Search covers the loaded rows.

```ts
history.items = [
  {
    id: 'release',
    title: 'Release notes',
    updated: '2026-12-04T12:00:00Z',
    href: '/chats/release',
    metadata: '4 Dec · Ada',
  },
];
history.current = 'release';
history.readOnly = true;
```

A link follows its destination. Rows without a supported destination emit `ki-open-conversation`. Use the JavaScript `items` property for destinations. HTML and GenUI JSON items use open buttons.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-conversation-list`: the default, only the tokens ki-conversation-list needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `cancel-label` (string, default 'Cancel'): Visible cancel action label.
- `confirm-delete-label` (string, default 'Delete this conversation?'): Accessible delete confirmation title.
- `current` (string | undefined): ID of the open conversation.
- `delete-label` (string, default 'Delete'): Visible delete action label.
- `empty-label` (string, default 'No conversations'): Text when no conversations match the current search.
- `items` (string | undefined): JSON array of conversations for HTML and declarative surfaces.
- `label` (string, default 'Chats'): Landmark name and visible heading.
- `locale` (string | undefined): Date label locale.
- `name-label` (string, default 'Chat name'): Name and placeholder for the inline title editor.
- `new-label` (string, default 'New chat'): Name of the new conversation control.
- `options-label` (string, default 'Options for'): Prefix of the options control name, followed by the conversation title.
- `pin-label` (string, default 'Pin'): Visible pin action label.
- `pinned-label` (string, default 'Pinned'): Caption for pinned conversations.
- `read-only` (boolean, default false): Use when the host only supports opening conversations. Hides rename, pin and delete actions. Leave false for editable history.
- `recent-label` (string, default 'Previous 7 days'): Caption for the other conversations from the last seven days.
- `rename-label` (string, default 'Rename'): Visible rename action label.
- `running-label` (string, default 'Agent working'): Accessible label of an in-progress conversation.
- `search-label` (string, default 'Search chats'): Search field name and placeholder.
- `searchable` (boolean, default false): Include a search field that filters conversation titles.
- `today-label` (string, default 'Today'): Caption for conversations updated today.
- `unpin-label` (string, default 'Unpin'): Visible unpin action label.
- `yesterday-label` (string, default 'Yesterday'): Caption for conversations updated yesterday.

## JavaScript properties

- `items` (readonly KiConversationHistoryItem[]): Conversations with stable IDs and ISO timestamps or epoch milliseconds. Each item can supply a destination through `href` and plain text through `metadata`, such as a date and author formatted by the host.

## Slots

None.

## Parts

- `actions`: The head of the history.
- `group-label`: A calendar group caption.
- `history`: The navigation enclosure.
- `open`: Control opening a conversation.
- `row`: A history row.
- `title`: Conversation title.

## Events

- `ki-delete` (CustomEvent<{ id: string }>): Requests deletion after approval.
- `ki-new-conversation` (CustomEvent<void>): Requests a new conversation.
- `ki-open-conversation` (CustomEvent<{ id: string }>): Requests to open a conversation.
- `ki-pin` (CustomEvent<{ id: string; pinned: boolean }>): Requests a change to the conversation's pinned state.
- `ki-rename` (CustomEvent<{ id: string; title: string }>): Requests a new title for an existing conversation.

## Methods

None.

## CSS custom properties

- `--ki-button-sm-height`: dimension used by the button component for sm height. Default: `var(--ki-space-10xl)`.
- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-conversation-list-bg`: History surface. Default: `var(--ki-card-bg)`.
- `--ki-conversation-list-border`: History outline. Default: `var(--ki-card-border-color)`.
- `--ki-conversation-list-fg`: History ink. Default: `var(--ki-text-high-em)`.
- `--ki-conversation-list-radius`: History corner. Default: `var(--ki-card-radius)`.
- `--ki-conversation-list-row-current-bg`: Current row fill. Default: `var(--ki-sidebar-item-current-bg)`.
- `--ki-conversation-list-row-current-fg`: Current row ink. Default: `var(--ki-sidebar-item-current-fg)`.
- `--ki-conversation-list-row-hover-bg`: Hovered row fill. Default: `var(--ki-list-item-hover-bg)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-outline-hairline-width`: Width of a hairline component surface edge. Default: `var(--ki-size-border-hairline)`.
- `--ki-spacing-action-compact-gap`: Compact gap between adjacent toolbar actions. Default: `var(--ki-space-xxs)`.
- `--ki-spacing-action-gap`: Gap between distinct actions in a horizontal group. Default: `var(--ki-space-md)`.
- `--ki-spacing-action-inset`: Interior space at the edge of an action surface or divider. Default: `var(--ki-space-xs)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-letter-spacing-spaced-out`: Expanded letter spacing for overlines (0.02em). Default: `var(--ki-font-letter-spacing-spaced-out)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
