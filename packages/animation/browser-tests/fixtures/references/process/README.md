# Process reference frames

The lead fills each case’s `captured/` directory on a browser-capable checkout.
The checked-in spec and profile are the inputs to capture.

```sh
export PATH=/opt/homebrew/bin:$PATH UV_OFFLINE=1 LC_ALL=C
bash scripts/gates/cache-env.sh -- pnpm --filter @kimen/elements exec playwright install chromium firefox webkit
bash scripts/gates/cache-env.sh -- node scripts/dev/capture-scene-references.mjs "$REFERENCE_JS" --scene process
```

Set `REFERENCE_JS` to the local reference JavaScript file with its CSS sibling.
Capture writes the SVGs and ordered paint records with their source digest.
