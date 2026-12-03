# Kimen Animation

`@kimen/animation` renders narrated SVG scenes with theme tokens and
keyboard playback controls. The 52 scenes span things and quantities, compare and compose,
time and change, mechanisms, ideas and language, systems and chance,
code and AI, and video pieces. Each scene accepts a closed `{ type, data, say }` spec with one
narration line per step. Browse the [scene families and examples](https://kimen.dev/docs/animation/)
to pick a scene and read its count, timing, and styling contract.

This example uses Process to show an ordered sequence.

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

Agents can read all scene schemas and validation guidance from
`@kimen/catalog/animation`. Hosts enable `animationCatalog` explicitly when
creating a guarded render surface. `validateSceneSpec` checks the scene's
structure. The MCP tools `validate_scene` and `validate_explainer` estimate
which text may be cut in the default theme. The `textFit` capacities in
`describe_scene` are estimates based on glyph advances. Browser shaping and
kerning can change the fit.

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

## Custom scenes

Register a trusted application module with `defineScene()` before mounting
`ki-scene-custom`. Supply a namespaced ID, duration in seconds and an ordered
list of cues starting at zero. Use Stage primitives to draw the scene.

```js
import '@kimen/tokens/css';
import { defineScene } from '@kimen/animation';
import { defineCustomElement } from '@kimen/animation/ki-scene-custom';

const type = 'acme/checkout';
const result = defineScene({
  id: type,
  name: 'Checkout flow',
  duration: 3,
  steps: [[0, 'Review your cart.'], [1.5, 'Place the order.']],
  fields: { label: { kind: 'text', required: true, min: 1, max: 40 } },
  example: { label: 'Cart' },
  build(stage, data) {
    stage.box({ id: 'cart', x: 225, y: 145, width: 190, height: 70, label: data.label });
    stage.highlight(1.5, 'cart');
  },
});

if (result.ok) {
  defineCustomElement();
  const scene = document.createElement('ki-scene-custom');
  scene.type = type;
  scene.spec = JSON.stringify({
    type,
    data: { label: 'Cart' },
    say: ['Review your cart.', 'Place the order.'],
  });
  document.body.append(scene);
}
```

The Stage builder runs synchronously. Registration plays each held step with the example data and reports
`{ ok, errors }`. The player validates its own scene spec against the declared
fields and cue count. The ID is unique to the document. Use
`checkCustomScene(definition)` for names and timing checks without running the
builder. Custom types are local to the application. Core catalog and MCP tools
use the shipped scene definitions.

## Authoring with kimen-mcp

Describe the viewer’s question in a line. Use `list_scenes` to match it to
a scene, then `describe_scene` for field and timing guidance. Fill the fields
with real content and write one `say` line per cue. Call `validate_scene`,
correct any errors, and validate again. For a piece, use `validate_explainer`.
Mark illustrative figures as sample data in the scene's `note` when it has one.

| Tool | Purpose |
| --- | --- |
| `list_scenes` | Discover the published types by family and viewer question. |
| `describe_scene` | Read fields, count ranges, timing profiles, parts, and an example. |
| `validate_scene` | Validate a scene spec and report precise field paths. |
| `validate_explainer` | Validate the frame settings and each scene in a piece. |
| `render_storyboard` | Render one still with narration per step. SVG is the default. Choose PNG for local image files. |
| `render_video` | Write WebM, SRT captions, and MP4 when the browser can encode H.264. |
| `validate_custom_scene` | Preflight a namespaced `defineScene` module in an offline browser. |

SVG storyboards run in Node. PNG, video, and custom-scene preflight require the
optional `playwright-core` peer and a local Chromium or Chrome. Use
`KIMEN_CHROMIUM_PATH` to select the browser executable. See the [tool inputs and setup](https://kimen.dev/docs/animation/agent-tools/).
The `kimen-animation` skill ships in the same Kimen plugin as the component
and GenUI skills.
