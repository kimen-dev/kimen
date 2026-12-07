# ki-terminal

> Read-only terminal transcript with a command, exit state and ANSI foreground colors.

## When to use

display live or completed output from a build, test or agent command.

## When not to use

accept shell input or present editable source.

## Examples

# ki-terminal examples

Set `output` to multiline text in HTML or update the JavaScript `lines` array as output arrives. ANSI foreground colors map to the theme. The output is a named, keyboard-focusable region. Completion announces the exit status while the reader can inspect the transcript at their own pace. The copy button copies the command. Specify duration in milliseconds.

## Success

```html
<ki-terminal command="npm run build" status="success" exit-code="0" duration="8400" output="Compiling&#10;Built the application."></ki-terminal>
```

## Running

```html
<ki-terminal command="npm test" output="Running tests…"></ki-terminal>
```

## Error

```html
<ki-terminal command="npm test" status="error" exit-code="1" output="&#27;[31mOne test failed.&#27;[0m"></ki-terminal>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-terminal`: the default, only the tokens ki-terminal needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `command` (string, required, default ''): Command shown in the header and available to copy.
- `copied-label` (string, default 'Copied'): Clipboard success announcement.
- `copy-error-label` (string, default "Couldn't copy"): Clipboard failure announcement.
- `copy-label` (string, default 'Copy command'): Name of the copy control.
- `duration` (number | undefined): Elapsed time in milliseconds.
- `error-label` (string, default 'Failed'): Text for a failed command.
- `exit-code` (number | undefined): Numeric exit status, when known.
- `exit-label` (string, default 'Exit'): Prefix for the numeric exit code.
- `label` (string, default 'Terminal'): Name of the frame.
- `output` (string, default ''): Multiline transcript for HTML and catalog usage. The lines property takes precedence.
- `output-label` (string, default 'Output'): Name of the scrollable transcript.
- `running-label` (string, default 'Running'): Text for a running command.
- `seconds-label` (string, default 's'): Unit for the displayed duration.
- `status` ("error" | "running" | "success", default 'running'): Current execution state.
- `success-label` (string, default 'Succeeded'): Text for a successful command.

## Slots

None.

## Parts

- `frame`: The transcript surface.
- `header`: The command, status and copy control.
- `output`: The focusable scroll region.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-code-border`: Frame and header divider. Default: `var(--ki-outline-low-em)`.
- `--ki-code-border-width`: Width of the frame and header divider. Default: `var(--ki-spacing-action-hairline)`.
- `--ki-code-comment`: Supporting syntax ink for comments. Default: `var(--ki-text-supporting)`.
- `--ki-code-font-family`: Typeface for source and line numbers. Default: `var(--ki-typography-family-mono)`.
- `--ki-code-font-size`: Compact text size for caption and source. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-code-function`: Syntax ink for function names. Default: `var(--ki-text-info-high-em)`.
- `--ki-code-keyword`: Syntax ink for keywords. Default: `var(--ki-text-primary-high-em)`.
- `--ki-code-line-height`: Line box height for caption and source. Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-code-number`: Syntax ink for numbers. Default: `var(--ki-text-warning-high-em)`.
- `--ki-code-padding`: Inset of the source and leading caption edge. Default: `var(--ki-layout-spacing-xl)`.
- `--ki-code-radius`: Corner radius of the figure. Default: `var(--ki-radius-component-lg)`.
- `--ki-code-string`: Syntax ink for strings. Default: `var(--ki-text-success-high-em)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-sm`: The sm spacing step for a stack or grid gap. Default: `var(--ki-space-sm)`.
- `--ki-menu-max-block-size`: Maximum popup height, bounded by the viewport. Default: `var(--ki-menu-layout-block-max)`.
- `--ki-terminal-bg`: Transcript surface. Default: `var(--ki-code-bg)`.
- `--ki-terminal-fg`: Transcript text. Default: `var(--ki-code-fg)`.
- `--ki-terminal-frame-bg`: Default bg for the rendered terminal. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-terminal-bg)`.
- `--ki-terminal-radius`: Card corner radius. Default: onmars `var(--ki-card-radius)`, material3 `initial`.
- `--ki-text-danger-high-em`: semantic color for text danger high em. Default: onmars `light-dark(#c21a45,var(--ki-color-danger-300))`, material3 `light-dark(#8c1d18,#f2b8b5)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
