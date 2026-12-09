# ki-page-header

> Arranges a page title with its location, supporting details and actions.

## When to use

give a page a consistent heading and place for navigation and actions.

## When not to use

title dialogs or cards. Use their own heading APIs.

## Examples

# Using ki-page-header

Use the default level-one heading at the top of a page. For a generated or embedded section, supply `heading-level="2"` or `"3"`. Give the breadcrumb its own navigation label. The action group moves below the title in a narrow container and wraps in author order.

```html
<ki-page-header heading="Deployments" description="Every release of Billing API.">
  <ki-breadcrumb slot="breadcrumb" label="Location">
    <ki-breadcrumb-item><a href="#projects">Projects</a></ki-breadcrumb-item>
    <ki-breadcrumb-item current>Deployments</ki-breadcrumb-item>
  </ki-breadcrumb>
  <ki-button slot="actions" variant="outline">Settings</ki-button>
  <ki-button slot="actions" variant="primary">Deploy</ki-button>
  <ki-badge slot="meta" size="sm" tone="success">Healthy</ki-badge>
  <ki-tabs slot="tabs" label="Billing API" value="releases">
    <ki-tab value="releases">Releases</ki-tab>
    <ki-tab value="logs">Logs</ki-tab>
  </ki-tabs>
</ki-page-header>
```

Embedded headings use a neutral wrapper and add no banner landmark.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-page-header`: the default, only the tokens ki-page-header needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `description` (string | undefined): Supporting copy below the heading.
- `heading` (string, required, default ''): Visible page title.
- `heading-level` ("1" | "2" | "3", default '1'): Use 1 for the page title and 2 or 3 for an embedded section.

## JavaScript properties

None.

## Slots

- `actions`: Page actions in keyboard order, with at most one primary action.
- `breadcrumb`: Named breadcrumb navigation, such as ki-breadcrumb.
- `meta`: Supporting details such as owners, timestamps and status.
- `tabs`: Optional ki-tabs or other authored section navigation.

## Parts

- `actions`: The action group.
- `description`: Supporting copy below the title.
- `header`: The entire page header.
- `heading`: The native page heading.
- `meta`: The supporting detail group.
- `title-row`: The title, description and actions.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-layout-spacing-26xl`: The 26xl spacing step for a stack or grid gap. Default: `var(--ki-space-26xl)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-page-header-action-gap`: Gap between header actions. Default: `var(--ki-layout-spacing-md)`.
- `--ki-page-header-detail-fg`: Description and detail ink. Default: `var(--ki-text-supporting)`.
- `--ki-page-header-heading-family`: Title typeface. Default: `var(--ki-typography-family-display)`.
- `--ki-page-header-heading-fg`: Title ink. Default: `var(--ki-text-high-em)`.
- `--ki-page-header-heading-leading`: Title line spacing. Default: `var(--ki-layout-spacing-11xl)`.
- `--ki-page-header-heading-size`: Title font size. Default: `var(--ki-layout-spacing-9xl)`.
- `--ki-page-header-heading-weight`: Title weight. Default: `var(--ki-typography-weight-display-normal)`.
- `--ki-page-header-section-gap`: Gap between header groups. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
