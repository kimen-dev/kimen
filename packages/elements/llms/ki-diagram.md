# ki-diagram

> Draws a flowchart, sequence or state diagram from a bounded subset of Mermaid text.

## When to use

explain a process, interaction sequence or state machine with a
labeled drawing, copyable source and SVG download. Use flowchart TD,
flowchart LR, sequenceDiagram or stateDiagram-v2. Supply source, heading
and description. Keep the source plain text.

## When not to use

for interactive graph editing, numeric charts, or diagrams
that need Mermaid scripting, styling directives or other diagram types.

## Examples

## Display a process

Give the diagram a heading and a description that explains the main relationship. Set `source` from JavaScript or use direct text in HTML. Escape HTML-sensitive characters in authored markup. The Source view displays the original text and can copy it. Use `heading-level` to fit the surrounding document outline.

```html
<ki-diagram heading="Order lifecycle"
  description="Ready orders ship. Orders that fail the check go back for repair.">
flowchart LR
  A[Order] --&gt; B{Ready?}
  B --&gt;|Yes| C[Ship]
  B -- No --&gt; D[Repair] --&gt; A
</ki-diagram>
```

## Source syntax

Use a supported header on the first statement. Blank lines and whole-line comments starting with `%%` are ignored. Identifiers start with an ASCII letter or underscore and can contain ASCII letters, digits, underscores and single hyphens between those characters. Labels support Unicode text.

| Header | Statements |
| --- | --- |
| `flowchart TD`, `flowchart LR` | Bare nodes `A`, boxes `A[Label]`, rounded boxes `A(Label)`, pills `A([Label])`, circles `A((Label))`, and decisions `A{Label}`. Use `A --> B`, `A -->\|Yes\| B` or `A -- Yes --> B`. Chain links or separate statements with semicolons. Use double quotes inside the shape or edge delimiters to include delimiter characters in a label. |
| `sequenceDiagram` | Declare lanes with `participant A` or `actor A as Reader`, or refer to them directly in messages. Use `A->>B: Request` and `B-->>A: Reply` for solid and dashed arrows, or `->` and `-->` for lines without arrowheads. A participant can send a message to itself. |
| `stateDiagram-v2` | Declare a state with `state Pending`, `state "In review" as Pending`, or `Pending: In review`. Draw a transition with `Pending --> Done: Approve`. Use `[*]` as the start on the left of an arrow or the end on the right. |

Use one statement per line for sequences and state diagrams. Labels are plain text. Directives, subgraphs, sequence blocks, nested states, links, Markdown formatting and custom styles are outside the subset. An unsupported statement shows an inline error and preserves the source. Keep input to 16,384 UTF-16 code units, 100 nodes or participants and 150 edges or messages.

## Show source first

```html
<ki-diagram heading="Order lookup" description="The service replies with the current status." view="source">
sequenceDiagram
  participant C as Customer
  participant S as Service
  C-&gt;&gt;S: Look up order
  S--&gt;&gt;C: Shipped
</ki-diagram>
```

Set `view="diagram"` to show the named image. Download SVG works from both views of a valid diagram and saves the current paint and selectable text. In MCP Apps, the host handles saving when it advertises support. Large drawings scroll inside the frame. Theme and contrast can be set on the page using the Kimen token stylesheets.

## Use in a guarded spec

Supply `heading`, `description` and `source` as props.

```json
{
  "version": 1,
  "root": {
    "component": "ki-diagram",
    "props": {
      "heading": "Order state",
      "description": "An order closes when archived.",
      "source": "stateDiagram-v2\n[*] --> Open\nOpen --> Closed: Archive\nClosed --> [*]"
    }
  }
}
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-diagram`: the default, only the tokens ki-diagram needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `copied-label` (string, default 'Copied'): Announcement after copying the source.
- `copy-error-label` (string, default "Couldn't copy source"): Announcement when copying the source fails.
- `copy-label` (string, default 'Copy source'): Accessible name of the source copy action.
- `description` (string | undefined, required): Required visible description and accessible image description.
- `diagram-label` (string, default 'Diagram'): Text of the choice that shows the drawing.
- `download-label` (string, default 'Download SVG'): Text of the SVG download action.
- `error-line-label` (string, default 'Line {line}'): Line-number label for a syntax error. Use {line} for the one-based line number.
- `heading` (string | undefined, required): Required visible heading and accessible image name.
- `heading-level` (number, default 3, minimum 2, maximum 6): Native heading level for the surrounding outline. Unsupported values use 3.
- `invalid-source-label` (string, default 'Unsupported or incomplete diagram syntax.'): Error shown when diagram syntax is unsupported or incomplete.
- `missing-metadata-label` (string, default 'Provide a diagram heading and description.'): Error shown when the heading or description is blank.
- `source` (string | undefined, required): Diagram source. If unset, direct text nodes supply the source in authored HTML.
- `source-label` (string, default 'Source'): Text of the choice that shows the original source.
- `source-limit-label` (string, default 'The diagram source is too long.'): Error shown when the source exceeds the overall input limit.
- `view` ("diagram" | "source", default 'diagram'): Visible view. The reflected value updates when a reader selects a view.
- `view-label` (string, default 'Show'): Accessible name of the view selector.

## JavaScript properties

None.

## Slots

- (default): Plain diagram text used when source is unset. Escape markup in HTML.

## Parts

- `description`: Visible image description.
- `diagram`: The SVG image.
- `error`: Inline error alert.
- `footer`: Row containing the download action.
- `frame`: Card surface and its border radius and padding.
- `header`: Heading, description and view selector.
- `heading`: Visible image heading.
- `source`: Frame containing the copyable source text.
- `viewport`: Keyboard-scrollable drawing area.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-density-space-scale`: Multiplies every scaled container padding and gap (card, dialog, alert, list, list item, select listbox, tab panel, tooltip). Default: `var(--ki-scale-unit)`.
- `--ki-diagram-bg`: Frame surface. Default: `var(--ki-card-bg)`.
- `--ki-diagram-border-color`: Frame hairline color. Default: onmars `var(--ki-card-border-color)`, material3 `var(--ki-card-outlined-border)`.
- `--ki-diagram-border-width`: Frame hairline width. Default: onmars `var(--ki-card-border-width)`, material3 `var(--ki-card-outlined-border-width)`.
- `--ki-diagram-dash`: Dash and gap length. Default: `var(--ki-space-xs)`.
- `--ki-diagram-decision-bg`: Decision node fill. Default: `var(--ki-card-filled-bg)`.
- `--ki-diagram-description-color`: Supporting text color. Default: `var(--ki-text-supporting)`.
- `--ki-diagram-description-gap`: Gap below the heading. Default: `var(--ki-space-xs)`.
- `--ki-diagram-description-line-height`: Description line height. Default: `var(--ki-typography-line-height-para)`.
- `--ki-diagram-description-size`: Description and node label size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-diagram-edge-color`: Connector and edge label color. Default: `var(--ki-text-supporting)`.
- `--ki-diagram-edge-label-size`: Edge label size. Default: `var(--ki-typography-size-overline)`.
- `--ki-diagram-emphasis-weight`: Title and label weight. Default: `var(--ki-typography-weight-body-medium)`.
- `--ki-diagram-error-bg`: Inline error surface. Default: `var(--ki-surface-danger-tint)`.
- `--ki-diagram-error-fg`: Inline error text. Default: `var(--ki-text-high-em)`.
- `--ki-diagram-fg`: Frame text. Default: `var(--ki-card-fg)`.
- `--ki-diagram-font-family`: Diagram and frame typeface. Default: `var(--ki-typography-family-body)`.
- `--ki-diagram-gap`: Gap between frame regions. Default: onmars `var(--ki-layout-spacing-xl)`, material3 `var(--ki-space-xl)`.
- `--ki-diagram-header-basis`: Preferred minimum heading width. Default: `var(--ki-space-26xl)`.
- `--ki-diagram-heading-line-height`: Heading line height. Default: `var(--ki-space-6xl)`.
- `--ki-diagram-heading-size`: Heading size. Default: `var(--ki-typography-size-title-1)`.
- `--ki-diagram-label-halo`: Edge label outline. Default: `var(--ki-size-border-medium)`.
- `--ki-diagram-node-bg`: Standard node fill. Default: `var(--ki-card-bg)`.
- `--ki-diagram-node-border`: Node boundary color. Default: `var(--ki-outline-control)`.
- `--ki-diagram-node-fg`: Standard node text. Default: `var(--ki-card-fg)`.
- `--ki-diagram-node-radius`: Node corner radius. Default: `var(--ki-button-md-radius)`.
- `--ki-diagram-padding`: Frame padding. Default: `var(--ki-space-5xl)`.
- `--ki-diagram-radius`: Frame corner radius. Default: `var(--ki-card-radius)`.
- `--ki-diagram-start-bg`: Start node fill. Default: `var(--ki-surface-primary-low-em)`.
- `--ki-diagram-start-border`: Start node boundary color. Default: `var(--ki-text-high-em)`.
- `--ki-diagram-start-fg`: Start node text. Default: `var(--ki-text-primary-on-primary-light)`.
- `--ki-diagram-stroke-base`: Twice the diagram stroke width. Default: `var(--ki-size-border-medium)`.
- `--ki-diagram-text-weight`: Supporting text weight. Default: `var(--ki-typography-weight-body-normal)`.
- `--ki-diagram-viewport-max-block-size`: Maximum visible drawing height. Default: `var(--ki-size-surface-sm)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
