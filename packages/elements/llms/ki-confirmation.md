# ki-confirmation

> An inline prompt for a decision about a proposed assistant action.

## When to use

Show the exact action and the details a person needs before
granting permission. A trusted host maps the two decision events to its
declared actions and records the outcome in state.

## When not to use

Report a completed action without a preceding request, or
block the rest of the interface with a modal decision (use ki-dialog).
The displayed action identifier is text and carries no execution authority.

## Examples

# Confirm an assistant action

Load `@kimen/tokens/css/base` to align the description list in the default slot.

```html
<ki-confirmation
  id="send-email-prompt"
  heading="Send this email?"
  action="send_email"
  approve-label="Send email"
  deny-label="Keep draft"
  consequence="Recipients will get the message immediately."
  remember
  remember-label="Allow sending email for the rest of this conversation"
>
  <dl>
    <dt>To</dt><dd>Ana Rivera</dd>
    <dt>Subject</dt><dd>Weekly report</dd>
  </dl>
</ki-confirmation>
```

A guarded UI spec binds each decision to its own action, one per event. A
binding by name alone is rejected, because the component declares two
events. `props.action` carries the visible tool identifier as text, never as
a URL, so the card renders under an origin allowlist too.

```json
{
  "version": 1,
  "actions": ["approve-send-email", "deny-send-email"],
  "root": {
    "component": "ki-confirmation",
    "props": {
      "heading": "Send this email?",
      "action": "send_email",
      "approve-label": "Send email",
      "deny-label": "Keep draft",
      "consequence": "Recipients will get the message immediately."
    },
    "action": { "ki-approve": "approve-send-email", "ki-deny": "deny-send-email" }
  }
}
```

The action data carries the card's props, not the event's detail. When the
decision needs the conversation preference, map the two events in trusted
host code instead. This MCP Apps example uses a ready `SurfaceBridge` whose
rendered spec declares `approve-send-email` and `deny-send-email` in its
top-level `actions` and leaves the card unbound.

```js
const prompt = document.querySelector('#send-email-prompt');

prompt.addEventListener('ki-approve', (event) => {
  if (event.composedPath()[0] !== prompt) return;
  bridge.dispatch('approve-send-email', {
    tool: 'send_email',
    remember: event.detail?.remember === true,
  });
});

prompt.addEventListener('ki-deny', (event) => {
  if (event.composedPath()[0] !== prompt) return;
  bridge.dispatch('deny-send-email', { tool: 'send_email' });
});
```

The host owns execution, deadlines and any conversation permission. Supply
outcome metadata and set the resolved state after recording the decision.

```js
prompt.resolvedBy = 'You';
prompt.resolvedAt = '10:32';
prompt.state = 'approved';
```

Call `await prompt.focusPrompt()` when the person is waiting for the request.
Keep the proposed inputs stable while the person is deciding. Mount a new
element if another request for the same tool replaces a pending one.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-confirmation`: the default, only the tokens ki-confirmation needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `action` (string, required): Tool identifier shown to the person and available for reporting by the host.
- `approve-label` (string, required): Approval text, such as "Send email". Required for pending HTML and all generated specs.
- `approved-label` (string, default 'Approved'): Localized outcome text when the host marks the request approved.
- `consequence` (string | undefined): Cost or irreversible effect to read before deciding, displayed as a warning note.
- `denied-label` (string, default 'Denied'): Localized outcome text when the host marks the request denied.
- `deny-label` (string, required): Refusal text, such as "Keep draft". Required for pending HTML and all generated specs.
- `expired-label` (string, default 'Expired'): Localized outcome text when the host marks the request expired.
- `heading` (string, required): Question naming the proposed action. Provide it before asking for a decision.
- `remember` (boolean, default false): Offers an unchecked preference limited to this action in the current conversation.
- `remember-label` (string, default 'Allow this action for the rest of this conversation'): Localized conversation permission label. Name the specific permission when possible.
- `resolved-at` (string | undefined): Display-ready, localized resolution time from the host, if known.
- `resolved-by` (string | undefined): Display-ready name of the person or service that resolved the request, if known.
- `state` ("approved" | "denied" | "expired" | "pending", default 'pending'): Host-controlled outcome. Resolve after recording a decision or expiring the request.
- `tone` ("danger" | "neutral", default 'neutral'): Use danger when approval is destructive. Unknown values use neutral.

## Slots

- (default): Details the person needs to make the decision. The Kimen page stylesheet aligns a direct description list in two columns.

## Parts

- `decisions`: The row of decision controls.
- `group`: The painted, labelled prompt or outcome surface.
- `heading`: The pending question.
- `remember`: The label of the conversation preference checkbox.
- `summary`: The resolved row.

## Events

- `ki-approve` (CustomEvent<{ remember: boolean }>): Explicit approval, with the conversation preference at the time of the decision.
- `ki-deny` (CustomEvent<void>): Explicit refusal of the pending request.

## Methods

- `focusPrompt()` (Promise<boolean>): Moves focus to the pending group and reports success. Call only when the host knows the person was waiting for this request. A focused editor keeps its focus, including editors inside open shadow roots.

## CSS custom properties

- `--ki-checkbox-border-width`: dimension used by the checkbox component for border width. Default: `var(--ki-space-xxs)`.
- `--ki-checkbox-checked-disabled-bg`: Checked disabled background. Default: onmars `var(--ki-surface-disabled-med-em)`, material3 `var(--ki-surface-disabled-low-em)`.
- `--ki-checkbox-checked-disabled-border`: color used by the checkbox component for checked disabled border. Default: `var(--ki-outline-none)`.
- `--ki-checkbox-checked-disabled-fg`: Checked disabled mark color. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-text-muted)`.
- `--ki-checkbox-checked-hover-bg`: color used by the checkbox component for checked hover background. Default: `var(--ki-surface-primary-med-em-hover)`.
- `--ki-checkbox-checked-rest-bg`: color used by the checkbox component for checked rest background. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-checkbox-checked-rest-border`: color used by the checkbox component for checked rest border. Default: `var(--ki-outline-none)`.
- `--ki-checkbox-checked-rest-fg`: color used by the checkbox component for checked rest foreground. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-checkbox-control-size`: dimension used by the checkbox component for control size. Default: `var(--ki-space-5xl)`.
- `--ki-checkbox-focus-ring-color`: color used by the checkbox component for focus ring color. Default: `var(--ki-focus-ring-color)`.
- `--ki-checkbox-focus-ring-offset`: dimension used by the checkbox component for focus ring offset. Default: `var(--ki-focus-ring-offset)`.
- `--ki-checkbox-focus-ring-shadow`: 3px focus glow. Pair it with the opaque focus indicator. Default: `var(--ki-focus-primary)`.
- `--ki-checkbox-focus-ring-width`: dimension used by the checkbox component for focus ring width. Default: `var(--ki-focus-ring-width)`.
- `--ki-checkbox-gap`: 12px gap between the medium checkbox and its label. Default: `var(--ki-space-xl)`.
- `--ki-checkbox-label-font-size`: 15px label text for the medium checkbox. Default: `var(--ki-typography-size-body-2)`.
- `--ki-checkbox-label-font-weight`: font weight used by the checkbox component for label font weight. Default: `var(--ki-typography-weight-body-normal)`.
- `--ki-checkbox-label-line-height`: Label line height (24px). Default: `var(--ki-typography-line-height-body-2)`.
- `--ki-checkbox-min-target`: dimension used by the checkbox component for min target. Default: `var(--ki-space-7xl)`.
- `--ki-checkbox-radius`: 6px corner radius of the checkbox. Default: onmars `var(--ki-radius-sm)`, material3 `var(--ki-radius-component-xxs)`.
- `--ki-checkbox-unchecked-disabled-bg`: Unchecked disabled background. Default: onmars `var(--ki-surface-disabled-med-em)`, material3 `var(--ki-surface-disabled-low-em)`.
- `--ki-checkbox-unchecked-disabled-border`: color used by the checkbox component for unchecked disabled border. Default: `var(--ki-outline-med-em)`.
- `--ki-checkbox-unchecked-disabled-fg`: Unchecked disabled mark color. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-text-muted)`.
- `--ki-checkbox-unchecked-hover-bg`: color used by the checkbox component for unchecked hover background. Default: `var(--ki-surface-s1)`.
- `--ki-checkbox-unchecked-hover-border`: color used by the checkbox component for unchecked hover border. Default: `var(--ki-outline-primary-high-em)`.
- `--ki-checkbox-unchecked-rest-bg`: color used by the checkbox component for unchecked rest background. Default: `var(--ki-surface-s0)`.
- `--ki-checkbox-unchecked-rest-border`: color used by the checkbox component for unchecked rest border. Default: `var(--ki-outline-control)`.
- `--ki-confirmation-backdrop-filter`: Complete backdrop effect behind the confirmation. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-confirmation-bg`: Solid raised background of the confirmation prompt and summary. Default: `var(--ki-surface-s1)`.
- `--ki-confirmation-bg-image`: Optional image painted over the solid confirmation background. Default: `var(--ki-surface-image-none)`.
- `--ki-confirmation-border`: Boundary of the confirmation surface. Default: `var(--ki-outline-med-em)`.
- `--ki-confirmation-border-width`: Stroke width of the confirmation boundary. Default: `var(--ki-size-border-hairline)`.
- `--ki-confirmation-fg`: Text on the confirmation surface. Default: `var(--ki-text-high-em)`.
- `--ki-confirmation-gap`: Block separation between confirmation rows. Default: `var(--ki-space-xl)`.
- `--ki-confirmation-group-bg`: Default bg for the rendered confirmation. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-confirmation-bg)`.
- `--ki-confirmation-group-border`: Default border for the rendered confirmation. Default: onmars `var(--ki-outline-low-em)`, material3 `var(--ki-confirmation-border)`.
- `--ki-confirmation-group-radius`: Default radius for the rendered confirmation. Default: onmars `var(--ki-card-radius)`, material3 `var(--ki-confirmation-radius)`.
- `--ki-confirmation-heading-font-family`: Typeface of the pending question. Default: `var(--ki-typography-family-heading)`.
- `--ki-confirmation-heading-gap`: Gap between the question and tool identifier. Default: `var(--ki-layout-spacing-xs)`.
- `--ki-confirmation-inline-gap`: Space between text and controls in a row. Default: `var(--ki-space-md)`.
- `--ki-confirmation-padding`: Space between the prompt's edge and its content. Default: `var(--ki-space-3xl)`.
- `--ki-confirmation-radius`: Corner radius of the confirmation surface. Default: `var(--ki-radius-big-component-xs)`.
- `--ki-confirmation-supporting-fg`: Ink of the tool identifier and detail labels. Default: `var(--ki-text-supporting)`.
- `--ki-corner-inline`: Small radius for an outline around inline content. Default: `var(--ki-radius-xxs)`.
- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-effect-component-primary-default-shadow`: Resting primary surface shadow and inner highlight. Set the shared backdrop filter separately to add blur. Default: onmars `0 0 rgba(0,0,0,0)`, material3 `0px 1px 2px 0px rgba(0,0,0,0.3),0px 1px 3px 1px rgba(0,0,0,0.15)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-markdown-inline-code-backdrop-filter`: Complete backdrop filter for inline code. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-markdown-inline-code-bg`: Solid backing of an inline code span. Default: `var(--ki-surface-s2)`.
- `--ki-markdown-inline-code-bg-image`: Optional image over the inline code backing. Default: `var(--ki-surface-image-none)`.
- `--ki-spacing-action-hairline`: Width of the frame and divider in an action surface. Default: `var(--ki-size-border-hairline)`.
- `--ki-surface-primary-med-em`: semantic color for surface primary med em. Default: onmars `light-dark(#1d1a16,#edebe7)`, material3 `light-dark(#6750a4,#d0bcff)`.
- `--ki-surface-special-dark-s0-light-s2`: semantic color for surface special dark s0 light s2. Default: `light-dark(var(--ki-surface-s2),var(--ki-surface-s0))`.
- `--ki-surface-special-light-s0-dark-s4`: semantic color for surface special light s0 dark s4. Default: `light-dark(var(--ki-surface-s0),var(--ki-surface-s4))`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-family-mono`: semantic font family for typography family mono. Default: `var(--ki-font-family-mono)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-line-height-para`: semantic dimension for typography line height para. Default: `var(--ki-font-line-height-para)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-body-2`: semantic dimension for typography size body 2. Default: `var(--ki-font-size-body-2)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-visually-hidden-size`: Nonzero edge for clipped text available to assistive technology. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
