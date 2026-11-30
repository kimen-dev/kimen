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
