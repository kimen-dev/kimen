# ki-drawer

> An edge-aligned sheet for a focused task that keeps the current page in context.

## When to use

Edit an item beside its list or offer a short set of actions in a
bottom sheet. Supply a heading and wire slotted actions in the application.
Use non-modal mode if people need to interact with the page while editing.

## When not to use

Menus, hover hints, permanent navigation, or work that needs a
full page. For a short interrupting decision in the center, use ki-dialog.

## Examples

## Edit details beside a list

Use `heading` to name the sheet. Open it from a focused trigger so focus can
return there. A scrim click dismisses a modal drawer by default. This example
vetoes scrim dismissal while edits are unsaved. Use `close-on-backdrop="false"`
to disable all scrim dismissal for a drawer.

```html
<ki-button id="edit-incident" type="button">Edit incident</ki-button>
<ki-drawer id="incident-editor" heading="Edit incident" placement="end">
  <ki-input label="Title" value="Search index rebuild"></ki-input>
  <ki-button slot="footer" id="save-incident" type="button" variant="primary">
    Save
  </ki-button>
</ki-drawer>

<script type="module">
  const editor = document.querySelector('#incident-editor');
  editor.querySelector('ki-input').addEventListener('input', () => {
    editor.setAttribute('data-unsaved', '');
  });
  document.querySelector('#edit-incident').addEventListener('click', () => editor.show());
  document.querySelector('#save-incident').addEventListener('click', () => {
    // Save the app's changes first.
    editor.removeAttribute('data-unsaved');
    editor.close();
  });
  editor.addEventListener('ki-close', (event) => {
    if (event.detail.reason === 'backdrop' && editor.hasAttribute('data-unsaved')) {
      event.preventDefault();
    }
  });
</script>
```

## Offer a short list of actions

A bottom sheet has a swipe handle and a keyboard-accessible Close button.
Use `close-label` to translate the button for your audience.

```html
<ki-drawer heading="Share incident" placement="bottom" size="20rem" open>
  <p>Choose how to share the incident.</p>
  <ki-button slot="footer" variant="secondary">Email</ki-button>
  <ki-button slot="footer" variant="primary">Copy link</ki-button>
</ki-drawer>
```

Use `modal="false"` when the page behind the drawer should stay interactive.
`placement="start"` and `placement="end"` follow the inherited direction.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-drawer`: the default, only the tokens ki-drawer needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `close-label` (string | undefined, default 'Close'): Accessible name for the built-in Close button. Translate this for localized interfaces.
- `close-on-backdrop` (boolean, default true): Closes a modal drawer on a scrim click. Set close-on-backdrop="false" to disable.
- `heading` (string, required): Title and accessible name. Provide a heading whenever the drawer opens.
- `modal` (boolean, default true): Makes the page behind the sheet inert. Set modal="false" for continued page interaction.
- `open` (boolean, default false): Reflected live state. Setting it to false requests dismissal and may be vetoed.
- `placement` ("bottom" | "end" | "start", default 'end'): Logical edge. Use bottom for an action sheet with a swipe handle. Unknown values use end.
- `size` (string | undefined): Optional CSS length. Overrides the 18rem themed width or bottom height cap.

## JavaScript properties

None.

## Slots

- (default): The drawer's content, such as fields or a short list of actions.
- `footer`: Optional actions such as Save. Wire these in the application.
- `header-actions`: Optional actions between the heading and Close button.

## Parts

- `body`: The scrollable content region.
- `close`: The built-in Close button.
- `dialog`: The native sheet surface.
- `footer`: The action row, collapsed when empty.
- `handle`: The decorative bottom-sheet swipe handle.
- `header`: The heading and action layout.
- `heading`: The visible title that names the sheet.

## Events

- `ki-close` (CustomEvent<KiDrawerCloseDetail>): Requests dismissal before the drawer closes, also on `close()` or a cleared `open`: it can fire without a gesture. Call preventDefault() to keep it open, for example when edits are unsaved. A scrim click reports detail.reason as 'backdrop'.

## Methods

- `close()` (Promise<void>): Requests dismissal. An application can veto it by canceling ki-close.
- `show()` (Promise<void>): Opens the sheet. A focused invoker receives focus again after modal dismissal.

## CSS custom properties

- `--ki-corner-control`: Deprecated alias kept for pre-Fase-1 consumers; use ki.radius.md. Default: `var(--ki-radius-md)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-dialog-backdrop-bg`: color used by the dialog component for backdrop background. Default: `var(--ki-overlay-high-em)`.
- `--ki-dialog-divider-width`: dimension used by the dialog component for the dividers under the heading and above the footer (Modal-header and Modal-actions 1px strokes). Zero removes them. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-zero)`.
- `--ki-drawer-backdrop-filter`: Complete backdrop filter applied behind the drawer surface. Default: `var(--ki-effect-no-backdrop-filter)`.
- `--ki-drawer-bg`: Raised surface color of the drawer. Default: `var(--ki-surface-s1)`.
- `--ki-drawer-bg-image`: Optional image layered over the drawer surface. Default: `var(--ki-surface-image-none)`.
- `--ki-drawer-close-size`: Preferred size of the Close button before the density minimum. Default: `var(--ki-layout-spacing-10xl)`.
- `--ki-drawer-fg`: Foreground color on the drawer surface. Default: `var(--ki-text-high-em)`.
- `--ki-drawer-handle-color`: Color of the bottom-sheet handle. Default: `var(--ki-outline-control)`.
- `--ki-drawer-handle-size`: Inline extent of the bottom-sheet handle. Default: `var(--ki-layout-spacing-10xl)`.
- `--ki-drawer-handle-thickness`: Thickness of the bottom-sheet handle. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-drawer-heading-font-family`: Typeface of the drawer title. Default: `var(--ki-typography-family-heading)`.
- `--ki-drawer-radius`: Radius of the corners on the inner edge of the drawer. Default: `var(--ki-corner-sheet)`.
- `--ki-drawer-shadow`: Resting elevation of the drawer. Default: `var(--ki-elevation-e4)`.
- `--ki-drawer-size`: Default inline size of a side sheet and block-size cap of a bottom sheet. Default: `var(--ki-layout-sheet-size)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-2xl`: The 2xl spacing step for a stack or grid gap. Default: `var(--ki-space-2xl)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xl`: The xl spacing step for a stack or grid gap. Default: `var(--ki-space-xl)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-duration-medium-1`: Medium motion duration 1. Material 3 uses 250ms and Onmars uses 240ms. Default: onmars `var(--ki-duration-moderate)`, material3 `250ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-outline-low-em`: semantic color for outline low em. Default: onmars `light-dark(rgba(24,22,19,0.1),rgba(255,250,240,0.1))`, material3 `light-dark(#e7e0ec,#36343b)`.
- `--ki-surface-hover-overlay-inverse`: semantic color for surface hover overlay inverse. Default: onmars `light-dark(var(--ki-color-black-3),var(--ki-color-white-3))`, material3 `light-dark(var(--ki-color-white-8),var(--ki-color-black-8))`.
- `--ki-surface-transparent`: Transparent surface backing for a background image that carries its own opacity. Default: `var(--ki-color-transparent-black)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-title-2`: semantic dimension for typography line height title 2. Default: `var(--ki-font-line-height-title-2)`.
- `--ki-typography-size-title-2`: semantic dimension for typography size title 2. Default: `var(--ki-font-size-title-2)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
