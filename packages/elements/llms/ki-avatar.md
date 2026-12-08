# ki-avatar

> A static identity visual that shows a person or entity at a glance through a fallback chain: portrait, then initials, then a built-in generic figure.

## When to use

a compact identity visual for a person or entity — a comment
author, a contact list item, a project member. Set `label` whenever the
avatar is the only carrier of the identity (no adjacent visible name);
compose several into `ki-avatar-group` for a compact "who is involved"
stack with overflow.

## When not to use

as a clickable control (compose the avatar inside an
interactive host such as ki-button), for logos or arbitrary illustrations
(plain `img`), or unlabeled when no adjacent text names the identity.

## Examples

The fallback chain is content, never a mode switch: a portrait that loads wins, `initials` render verbatim otherwise, and a built-in generic figure covers the rest; `label` exposes the avatar as a named non-interactive image:

```html
<ki-avatar label="Ana García" src="/avatars/ana.png" initials="AG"></ki-avatar>
<ki-avatar label="Sam Bel" initials="SB"></ki-avatar>
<ki-avatar label="Guest"></ki-avatar>
```

Beside a visible name the avatar is decorative — omit `label` so assistive technology hears the name exactly once:

```html
<p><ki-avatar initials="AG" size="sm"></ki-avatar> Ana García</p>
```

`size` steps over the shared scale (`xxs` to `xl`, default `md`); an unrecognized value keeps the medium metrics:

```html
<ki-avatar label="Ana García" initials="AG" size="xs"></ki-avatar>
<ki-avatar label="Ana García" initials="AG"></ki-avatar>
<ki-avatar label="Ana García" initials="AG" size="xl"></ki-avatar>
```

Use `ki-counter dot` in the `counter` slot for decorative presence when the avatar label already carries the state. Use `ki-status` in the `status` slot when presence needs its own accessible name. Both dots sit on the lower trailing edge of round avatars and in the lower trailing corner of square avatars.

```html
<ki-avatar label="Ana García, online" initials="AG">
  <ki-counter slot="counter" tone="success" dot></ki-counter>
</ki-avatar>

<ki-avatar label="Sam Bel" initials="SB">
  <ki-status slot="status" tone="success" label="Online" ring></ki-status>
</ki-avatar>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-avatar`: the default, only the tokens ki-avatar needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `initials` (string | undefined): Initials rendered verbatim as the second fallback step — never derived from the label, never truncated (FR-003). Catalog guidance: one to two characters. With a label present the initials are presentational; assistive technology receives the label alone.
- `label` (string | undefined): Accessible name for the identity ("Ana García"). With a label the avatar is exposed as a named non-interactive image (role `img`) in every content mode — the portrait never carries a second alternative text of its own. Without a label the avatar is decorative and contributes nothing to the accessibility tree; the identity must then live in adjacent visible text (FR-002).
- `size` ("lg" | "md" | "sm" | "xl" | "xs" | "xxs", default 'md'): Size step over the shared scale; per-size metrics (box, initials font, figure glyph) are per-theme component tokens, never hardcoded (FR-004). An unrecognized value matches no style selector, so the avatar keeps the default medium metrics (fallback by CSS construction, FR-007).
- `src` (string | undefined, URL): Portrait URL, the first step of the fallback chain. When it fails to load — initially or at runtime — the avatar silently falls back to the initials (or the generic figure) with no error, no layout change and no event (FR-001). Loading policy follows the platform image defaults.

## JavaScript properties

None.

## Slots

- `counter`: Decorative ki-counter. Counts sit at the top end, dots at the lower trailing edge. Include its meaning in the avatar label.
- `status`: Labeled ki-status for presence with its own accessible name. The dot sits at the lower trailing edge.

## Parts

- `avatar`: The avatar box: size, shape, surface, border and typography.
- `icon`: The built-in generic person figure of the last fallback step.
- `image`: The portrait image when `src` is set and loads.
- `initials`: The verbatim initials text of the second fallback step.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-avatar-bg`: Fill behind initials and the fallback icon. Onmars uses a neutral surface. Default: onmars `var(--ki-surface-s3)`, material3 `var(--ki-surface-primary-med-em)`.
- `--ki-avatar-border-color`: Color of the border around initials or the fallback icon, with scheme-aware contrast. Default: onmars `var(--ki-outline-base-em)`, material3 `var(--ki-outline-none)`.
- `--ki-avatar-border-width`: 1px border around initials or the fallback icon. Loaded portraits fill the avatar without this border. Default: `var(--ki-size-border-hairline)`.
- `--ki-avatar-fg`: Color of initials and the fallback icon. Onmars uses supporting text color, which strengthens in high contrast. Default: onmars `var(--ki-text-supporting)`, material3 `var(--ki-text-primary-on-primary)`.
- `--ki-avatar-font-family`: font family used by the avatar component for initials: the body family (Instrument Sans in onmars v2). Default: `var(--ki-typography-family-body)`.
- `--ki-avatar-font-weight`: Font weight of avatar initials (600). Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-avatar-lg-font-size`: Font size of initials at size lg (15px). Default: `var(--ki-typography-size-body-2)`.
- `--ki-avatar-lg-icon-size`: Fallback icon size at size lg (24px). Default: `var(--ki-space-7xl)`.
- `--ki-avatar-lg-size`: Box at size lg (48px). Default: `var(--ki-space-14xl)`.
- `--ki-avatar-md-font-size`: Font size of initials at size md (13px). Default: `var(--ki-typography-size-body-1)`.
- `--ki-avatar-md-icon-size`: Fallback icon size at size md (20px). Default: `var(--ki-space-5xl)`.
- `--ki-avatar-md-size`: Box at size md (40px). Default: `var(--ki-space-12xl)`.
- `--ki-avatar-radius`: Corner radius for the avatar shape. The default makes it circular. Default: `var(--ki-radius-round)`.
- `--ki-avatar-sm-font-size`: Font size of initials at size sm (12px). Default: `var(--ki-typography-size-caption-2)`.
- `--ki-avatar-sm-icon-size`: Fallback icon size at size sm (18px). Default: `var(--ki-space-4xl)`.
- `--ki-avatar-sm-size`: Box at size sm (32px). Default: `var(--ki-space-10xl)`.
- `--ki-avatar-xl-font-size`: Font size of initials at size xl (18px). Default: `var(--ki-typography-size-title-2)`.
- `--ki-avatar-xl-icon-size`: Fallback icon size at size xl (28px). Default: `var(--ki-space-9xl)`.
- `--ki-avatar-xl-size`: Box at size xl (56px). Default: `var(--ki-space-16xl)`.
- `--ki-avatar-xs-font-size`: Font size of initials at size xs (10px). Default: `var(--ki-typography-size-caption-1)`.
- `--ki-avatar-xs-icon-size`: 14px fallback icon for the xs avatar. Default: `var(--ki-space-2xl)`.
- `--ki-avatar-xs-size`: Box at size xs (24px). Default: `var(--ki-space-7xl)`.
- `--ki-avatar-xxs-font-size`: Font size of initials at size xxs (10px). Default: `var(--ki-typography-size-caption-1)`.
- `--ki-avatar-xxs-icon-size`: Fallback icon size at size xxs (14px). Default: `var(--ki-space-2xl)`.
- `--ki-avatar-xxs-size`: Box at size xxs (20px). Default: `var(--ki-space-5xl)`.
- `--ki-counter-dot-size`: Width and height of the presence dot. Default: `var(--ki-notification-marker-dot-size)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-status-size`: 4px diameter of the status dot. Default: onmars `var(--ki-space-md)`, material3 `var(--ki-space-sm)`.
