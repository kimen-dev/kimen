# Kimen Animation

`@kimen/animation` renders narrated SVG scenes with theme tokens and
keyboard playback controls. Process depicts an ordered sequence with two to six
stages. Agents can author its content against `@kimen/catalog/animation`.

```sh
npm install @kimen/animation @kimen/tokens
```

```js
import '@kimen/tokens/css';
import { defineCustomElement } from '@kimen/animation/ki-scene-process';

defineCustomElement();
const scene = document.createElement('ki-scene-process');
scene.autoplay = false;
scene.spec = JSON.stringify({
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Build' }] },
  say: ['Write the code.', 'Build the output.', 'The output is ready.'],
});
document.body.append(scene);
```

The loader registers scenes as they appear in the document. Use this entry
point in place of the direct registration above when the page loads scene tags
dynamically.

```js
import '@kimen/tokens/css';
import { defineCustomElements, observeRoot } from '@kimen/animation/loader';

await defineCustomElements();
// Use await observeRoot(root) for an application-owned shadow root.
```

The `spec` property accepts JSON text. A direct child
`<script type="application/json">` can supply the same text in authored HTML.
The property takes precedence when both are supplied. For a compact install, load
`@kimen/tokens/css/core` and `@kimen/tokens/css/ki-scene`. Add the Material 3
stylesheet when the host uses that theme.

Agents can read the Process schema and validation guidance from
`@kimen/catalog/animation`. Hosts enable `animationCatalog` explicitly when
creating a guarded render surface.

Use `play()`, `pause()`, `seek(seconds)` and `goToStep(index)` on a registered
element. The last two take authored seconds and a zero-based step index.
`ki-step` reports the index and caption. `ki-end` follows the final hold.
The `--ki-scene-tempo` token sets the playback time multiplier from 0.25 to 4.
`--ki-scene-hold` adds 0 to 10 seconds after the final authored frame.
The stage respects the host's motion preference by default. Localize the
button and stage names with the label props.

Override `--ki-scene-*` tokens on the host. Node and connector parts expose paint
overrides for individual scene elements. Shape and motion tokens belong on
the host or an ancestor. React, Vue and Angular use the custom
elements directly. Animation has no generated framework wrappers.

Scene writers can use `Stage.travel()` with `reverse` and `fade`. Use
`highlight` to emphasize parts between normalized distances along the authored
path. Omit the upper bound to keep a part emphasized through the path end.
Use the `words` text option to address words by zero-based locale-segmented index.
`wordBounds()` measures a visible word in stage units. `highlightWord()`,
`underlineWord()` and `circumscribeWord()` target that same index. Supply
stable part IDs for the underline and outline. Fit the phrase so the selected
word is visible when placing a callout.

When adding a scene, record the measured loader and Animation tarball growth
under `sizeBudget.inventory` in its `component.json`. Catalog opt-in also
adds allowances for the Catalog and A2UI bundles and tarballs. Release package
verification and the Animation size check add these allowances to shared
base limits.

## Explainers and storyboards

Register `ki-explainer` from `@kimen/animation/ki-explainer` or via the loader.
Supply a piece with a title, an optional locale, a 16:9 frame with a frame
rate of 24, 25, 30, 50 or 60, and one or more scene specs. The element loads
the scene definitions it needs. Each scene can set `transition: "fade"`.
Playback defaults to a cut. The timeline includes each scene's hold and any
fade into the next scene. `seek(seconds)` uses that timeline, and
`goToStep(index)` selects a zero-based step across the whole piece.
`ki-scene-change` reports `{ index, type }` before the first `ki-step` cue for
that scene. The cue carries a zero-based index within the scene and its caption.

Set `motion="storyboard"` on any scene or explainer for one still per step,
with its supplied narration under the image. Translate the frame names with
`step-label` and the piece position with `scene-label`. Export callers can use
`storyboardFrames(definition, data, say)` from `@kimen/animation` to obtain
the same step-end times and lines.

`@kimen/catalog/animation` exports `explainerSchema`,
`validateExplainerSpec` and the opt-in `animationCatalog`. The
`validate_explainer` tool in `kimen-mcp` returns the verdict and indexed
error messages.
