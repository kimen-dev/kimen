# ki-notification-center

> An anchored history of notifications with an unread count and item actions.

## When to use

Collect mentions and recent activity for later review.

## When not to use

Transient feedback or an inline error.

## Examples

# Using ki-notification-center

Use `items` in JavaScript for notification data with multiple actions, or direct `ki-notification` children for declarative data. An optional `for` points to your own notification button by ID. The built-in bell displays the unread count.

Activate a row to mark it read. Mark all as read announces the number of items changed, including items outside the active filter. The `ki-select` event reports the row or action in `detail.value`, with `detail.id` on item actions and `detail.readIds` on read changes. Persist those changes in the application when supplying a new feed. Pending reads follow existing item IDs through feed updates, and every bulk action announces its own count. Escape returns focus to the bell.

```html
<ki-notification-center open settings-label="Notification settings" view-all-label="View all notifications">
  <ki-notification value="mention" heading="Ana mentioned you" group="Today" time="4 min ago" actor="AG" mention>Can you check the dark palette?</ki-notification>
  <ki-notification value="deployment" heading="Deploy failed" group="Today" time="18 min ago" icon-name="circle-x" action-label="View logs">Search index</ki-notification>
  <ki-notification value="report" heading="Weekly report is ready" group="Earlier" time="Yesterday" read></ki-notification>
</ki-notification-center>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-notification-center`: the default, only the tokens ki-notification-center needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `all-label` (string, default 'All'): Visible name of the all filter.
- `empty-label` (string, default 'No notifications.'): Text shown when the selected filter has no matches.
- `filter` ("all" | "mentions" | "unread", default 'all'): Active notification filter.
- `filter-label` (string, default 'Show notifications'): Accessible name of the filter controls.
- `for` (string | undefined, ID of another element of the same spec): ID of an external trigger in the same tree. Omit for the built-in bell.
- `heading` (string, default 'Notifications'): Visible heading and accessible name of the panel.
- `mark-all-label` (string, default 'Mark all as read'): Visible label for the bulk read action.
- `marked-label` (string, default 'Notifications marked as read: {count}.'): Announced after marking unread notifications read. The component replaces {count}.
- `mentions-label` (string, default 'Mentions'): Visible name of the mentions filter.
- `open` (boolean, default false): Whether the anchored panel is open.
- `settings-label` (string, default ''): Name of the optional settings action. Omit to hide it.
- `trigger-label` (string, default '{heading}, {count} unread'): Unread trigger label. The component replaces {heading} and {count}.
- `unread-filter-label` (string, default 'Unread · {count}'): Visible name of the unread filter. The component replaces {count}.
- `unread-label` (string, default '{title}, unread'): Accessible name for an unread row. The component replaces {title} with the visible row text.
- `value` (string, default ''): Last selection as JSON. It uses the same fields as the selection event.
- `view-all-label` (string, default ''): Label of the optional action for opening the full feed.

## Slots

- (default): ki-notification declarations when the items property is omitted.

## Parts

- `feed`: Scrollable notification groups.
- `filters`: Notification filters.
- `header`: Panel heading and global actions.
- `item`: Notification row.
- `panel`: Non-modal dialog surface.
- `row-action`: Opens a notification and marks it read.
- `trigger`: Built-in bell invoker.

## Events

- `ki-select` (CustomEvent<KiNotificationSelectDetail>): Reports row, inline, or feed actions. The application handles their effect.

## Methods

None.

## CSS custom properties

- `--ki-button-border-width`: Border width (1px when enabled), drawn inside the padding so the label stays in place. Default: onmars `var(--ki-size-border-hairline)`, material3 `0.0625rem`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-disabled-fg`: Disabled text color of the neutral quaternary button. The color alone signals the disabled state. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-text-muted)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-quaternary-neutral-rest-bg`: color used by the button component for quaternary neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-rest-fg`: Neutral quaternary button text color at rest. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-secondary-neutral-hover-bg`: Fill of the neutral secondary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-special-light-s2-dark-s3)`, material3 `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-rest-bg`: Resting fill of the neutral secondary button. Onmars v2 uses white. Default: `var(--ki-surface-special-secondary-alpha-base)`.
- `--ki-button-secondary-neutral-rest-border`: Top and inline border color of the neutral secondary button at rest. Default: onmars `var(--ki-outline-secondary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-secondary-neutral-rest-fg`: Neutral secondary button text color at rest. Default: `var(--ki-text-high-em)`.
- `--ki-button-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-button-xs-gap`: 4px gap between the icon and label on xs buttons. Default: `var(--ki-space-xs)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-padding-inline`: Border-inclusive inline inset at xs (6px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-sm)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-corner-activity-mark`: Round corners for rings and typing dots. Default: `var(--ki-radius-round)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-3xl`: The 3xl spacing step for a stack or grid gap. Default: `var(--ki-space-3xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-list-item-hover-bg`: Background of an unselected hovered interactive list row. Default: `var(--ki-surface-s2)`.
- `--ki-list-item-interactive-radius`: Corner radius of link and option rows. Default: `var(--ki-radius-component-md)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-notification-center-panel-bg`: Feed panel fill. Default: `var(--ki-popover-bg)`.
- `--ki-notification-center-panel-fg`: Feed panel text. Default: `var(--ki-popover-fg)`.
- `--ki-notification-center-panel-width`: Feed panel width. Default: `var(--ki-size-surface-sm)`.
- `--ki-notification-center-row-press`: Pressed transform of a notification inside the feed. Default: onmars `var(--ki-motion-transform-row-press)`, material3 `var(--ki-transform-action-press)`.
- `--ki-notification-center-row-radius`: Corner of a notification inside the feed. Default: onmars `var(--ki-menu-layout-row-radius)`, material3 `var(--ki-list-item-interactive-radius)`.
- `--ki-notification-center-unread-mark`: Unread mark ink. Default: `var(--ki-text-primary-high-em)`.
- `--ki-popover-border`: Popover outline colour. Default: `var(--ki-outline-low-em)`.
- `--ki-popover-border-width`: Outline thickness for a small anchored surface. Default: `var(--ki-anchored-surface-border-width)`.
- `--ki-popover-gap`: Space between a floating surface and its trigger. Default: `var(--ki-anchored-surface-gap)`.
- `--ki-popover-radius`: Corner radius for a small anchored surface. Default: `var(--ki-anchored-surface-radius)`.
- `--ki-popover-shadow`: Popover elevation. Default: `var(--ki-elevation-e3)`.
- `--ki-surface-s3`: semantic color for surface s3. Default: onmars `light-dark(var(--ki-color-gray-200),var(--ki-color-dark-700))`, material3 `light-dark(#ece6f0,#2b2930)`.
- `--ki-text-high-em`: semantic color for text high em. Default: onmars `light-dark(var(--ki-color-gray-950),#edebe7)`, material3 `light-dark(#1d1b20,#e6e0e9)`.
- `--ki-text-med-em`: semantic color for text med em. Default: onmars `light-dark(#5e5953,#bfbcb6)`, material3 `light-dark(#49454f,#cac4d0)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-para`: semantic dimension for typography line height para. Default: `var(--ki-font-line-height-para)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-1`: semantic dimension for typography size caption 1. Default: `var(--ki-font-size-caption-1)`.
- `--ki-typography-size-title-1`: semantic dimension for typography size title 1. Default: `var(--ki-font-size-title-1)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
