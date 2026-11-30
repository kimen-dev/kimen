# ki-stack-trace

Read and copy a Node stack trace with internal frames folded.

```html
<ki-stack-trace trace="Error: failed to load
    at load (src/tasks.ts:14:2)
    at run (node:internal/task:2:5)"></ki-stack-trace>
```

```js
trace.resolveFrameHref = ({ file, line }) => `/source?file=${encodeURIComponent(file)}#L${line}`;
```
