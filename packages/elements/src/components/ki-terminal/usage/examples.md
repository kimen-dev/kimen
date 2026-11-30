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
