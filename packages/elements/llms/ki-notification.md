# ki-notification

> An authored notification displayed by a notification center.

## When to use

Declare notification rows in HTML or a guarded spec.

## When not to use

Standalone status messages or temporary feedback.

## Examples

# Using ki-notification

Place this element directly in `ki-notification-center` with a stable `value` and a visible `heading`. Add plain text context in the default slot. Use `icon-name` for a registered glyph. Use `group`, `mention` and `read` to classify the row, and `action-label` to add one action that reports `open` with the notification ID.

```html
<ki-notification-center open>
  <ki-notification value="deployment" heading="Deploy failed" group="Today" time="4 min ago" action-label="View logs">Search index</ki-notification>
</ki-notification-center>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-notification`: the default, only the tokens ki-notification needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `action-label` (string, default ''): Optional visible action label. The action reports the value open.
- `actor` (string, default ''): Actor initials for a notification about a person.
- `group` (string, default ''): Optional heading for the group containing this item.
- `heading` (string, required, default ''): Notification title.
- `icon-name` (string, default ''): Decorative icon name for a system notification.
- `mention` (boolean, default false): Whether this notification appears under Mentions.
- `read` (boolean, default false): Whether the notification has been read.
- `time` (string, default ''): Optional time label, such as Yesterday.
- `value` (string, required, default ''): Stable identifier reported when this notification is activated.

## JavaScript properties

None.

## Slots

- (default): Plain text supporting content.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
