# @kimen/mcp-server

The Kimen MCP server provides the `kimen-mcp` stdio binary. Agents can
browse the catalog, validate UI specs, and render them as MCP Apps.
Kimen Animation tools export explanations and validate custom scene modules.

The catalog and component descriptions come from the generated
`@kimen/catalog` and component manifest. An MCP Apps host renders an
accepted UI spec in the guarded
[`@kimen/adapter-mcp-apps`](https://github.com/kimen-dev/kimen/blob/main/packages/adapter-mcp-apps/README.md)
surface. Other clients receive a plain-text outline and static charts.

The exact MCP and MCP Apps revisions it serves are in [`COMPAT.md`](./COMPAT.md).

## Install from npm

With Node.js 22 or later, use this command to install and start the stdio
server:

```bash
npx -y -p @kimen/mcp-server@0.10.1 kimen-mcp
```

## Run from the repository

To work on the server or try a change that has not been released, build it
locally and point your host at the binary.

```bash
pnpm exec nx run @kimen/mcp-server:build
```

```bash
claude mcp add kimen -- node --permission --allow-fs-read=/absolute/path/to/kimen/packages/mcp-server/dist/kimen-mcp.mjs /absolute/path/to/kimen/packages/mcp-server/dist/kimen-mcp.mjs
```

For Claude Desktop, the same command goes in `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "kimen": {
      "command": "node",
      "args": [
        "--permission",
        "--allow-fs-read=/absolute/path/to/kimen/packages/mcp-server/dist/kimen-mcp.mjs",
        "/absolute/path/to/kimen/packages/mcp-server/dist/kimen-mcp.mjs"
      ]
    }
  }
}
```

Codex, Antigravity, OpenCode, Gemini CLI, VS Code and Cursor take the same
command in their own config formats: see
[Connect your agent](https://kimen.dev/docs/guides/connect-agents/).

`--permission` with read access to the binary alone serves the catalog and
MCP Apps tools. Animation loads the shipped export assets on demand. The
browser-backed tools also need to launch a browser process, and file exports
need write access to the job directory. The binary takes no arguments.

## Tools

| Tool | Use it to | Answer |
| --- | --- | --- |
| `kimen_list_blocks` | choose a page pattern | block IDs and usage guidance |
| `kimen_get_block` | fill a block | `{ id }` → a closed slot schema and a validated example |
| `kimen_list_components` | choose components | every catalog component with its description and when to use it, and when not |
| `kimen_describe_component` | write a node for one component | `{ tag }` → its props (types, allowed values, defaults, required), slots, events, `--ki-*` tokens and parts; the text is the emitter's authoring block for it |
| `kimen_validate_spec` | draft and correct a spec | `{ spec }` → `{ ok, issueCount, issues[] }`, each issue `{ code, path, message, value? }`; at most 50 issues listed, values cut to 256 characters |
| `validate_explainer` | validate an Animation piece | `{ spec }` → `{ ok, errors }` with paths for each invalid scene field |
| `kimen_render_spec` | show the spec to the person | `{ spec }` → the MCP Apps surface result, a text outline and static inline charts for plain MCP clients. Invalid specs return issues |
| `kimen_surface_action` | — (app-only) | the surface's declared actions (with the node `id` and page `revision` the surface adds, accepted and ignored); acknowledged only when a surface rendered on the same connection declared them; each acknowledgment asks the surface to relay the action to the model |

`spec` is a UI spec object, or the same JSON as text. The catalog, the
spec-authoring guide and the spec JSON Schema are also resources:
`kimen://catalog`, `kimen://guide/ui-spec` and `kimen://schema/ui-spec`;
the surface document is `ui://kimen/surface`.

## Why it is safe

- **"Valid" means "the guarded renderer will paint it".** Validation and
  render run `preflightUiSpec` from `@kimen/catalog`: the renderer's own
  preparation step without a DOM, with its 262,144-byte, 32-level and
  512-component budgets. A spec that does not pass is never rendered.
- **Only catalog components, only declared actions.** Components outside the
  catalog are refused by name. An action reaches the server only if a surface
  it rendered declared it. The server then asks the surface to relay it, and
  a host that advertises text messages receives one user message,
  `kimen-surface-action {"action":…,"data":…}`, a single line of at most
  8192 bytes that the surface builds from what it sent (spec 040). The
  render tool's description tells the model how to read it.
- **URL properties are refused.** The surface declares no network origin, so
  no URL could load or open there.
- **Bounded input.** A stdio message over 4 MiB is discarded before it is
  parsed and reported on stderr; the server keeps serving.
- **Plain-text fallback.** The text outline sits in a code fence no spec
  string can close, so a host that renders tool text as Markdown still shows
  it as text.
- **Standalone catalog and Apps.** One ESM file bundles those tools, the MCP
  SDK (`@modelcontextprotocol/server@2.4.0`), the catalog and the surface
  document. Animation code and assets load on demand from the same package.
  A fresh build is byte-identical to the shipped files.

## When to use

Use it when an agent should compose Kimen UI in a conversation: explore the
catalog, draft a spec, validate it, and show it to the person. If you are
building your own MCP server that returns Kimen surfaces from your own tools,
use
[`@kimen/adapter-mcp-apps`](https://github.com/kimen-dev/kimen/blob/main/packages/adapter-mcp-apps/README.md)
directly. If you control the rendering page, use
[`@kimen/catalog`](https://github.com/kimen-dev/kimen/blob/main/packages/catalog/README.md).

## Animation scenes

Start with the viewer’s question. Pick a scene, fill its fields with real
content, and write one `say` line per step. Validate again after correcting
any errors. Use a scene element for playback and an SVG storyboard for stills.

| Tool | Arguments | Result |
| --- | --- | --- |
| `list_scenes` | None | `{ scenes }` with each `type`, `family` and `question`. |
| `describe_scene` | `{ type }` | Fields, cross-field rules, schedule profiles, part patterns and example spec. |
| `validate_scene` | `{ spec }` | `{ ok, errors }`, using the scene catalog validator. |
| `validate_explainer` | `{ spec }` | The verdict and indexed errors for the piece, including its frame. |

Pass a scene as a JSON object or serialized JSON with `type`, `data`, and
`say`. Standalone specs have a 65,536-byte UTF-8 limit. Invalid specs return
field errors before rendering.

The binary size gate uses the Node version pinned in `.node-version`. New
opted-in scenes can record measured binary growth in
`sizeBudget.inventory.mcpServer` in their Animation component metadata.

## Animation export

Install the server and its optional browser peer in the same Node installation.

```sh
npm install @kimen/mcp-server playwright-core@1.65.2
export KIMEN_CHROMIUM_PATH=/path/to/chromium-or-chrome
npx --no-install kimen-mcp
```

Kimen uses an installed Chromium or Google Chrome executable. When
`KIMEN_CHROMIUM_PATH` is unset, it checks standard install locations, PATH and
the browser cache visible to Playwright. The browser needs to support
headless operation with its sandbox enabled. Startup, catalog queries,
MCP Apps and SVG storyboards work without the browser peer.

On Linux, OS policy can prevent Chromium from starting its sandbox. On Ubuntu,
use a browser installation with sandbox support or ask your administrator to
allow unprivileged user namespaces in an AppArmor profile for the executable
used by Kimen. See [Chromium's AppArmor guidance](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md).

Each export accepts `spec` as a JSON object or serialized JSON.

- A scene uses `{ type, data, say }`, with one narration line per authored step.
  An optional `locale` sets the language for number and text formatting.
- An explainer uses `{ title, locale?, frame?, scenes }`. A scene can override
  the explainer locale and use `transition: "cut"` (default) or
  `transition: "fade"` on entry. The outgoing scene holds at its final frame,
  then a fade blends to the incoming opening using `--ki-scene-transition`.
  The next narration starts with the incoming scene's clock.

| Tool | Options | Result |
| --- | --- | --- |
| `render_video` | `spec`, `frame`, `size`, `theme`, `scheme`, `outputDir` | Absolute paths under `files.webm`, `files.srt` and, with usable H.264 WebCodecs, `files.mp4`. Also returns `srt`, `frameCount`, `frame`, `size` and an `mp4Unavailable` reason when applicable. |
| `render_storyboard` | The same options plus `format: "svg" \| "png"` | One frame per step with zero-based scene and step indices, its local time and narration. Default SVG returns inline `svg`. PNG returns absolute `path` values and uses Chromium's font and layout measurements. |
| `validate_custom_scene` | `{ source }` | `{ ok, errors }` for one self-contained JavaScript module. |

`frame.aspect` is `"16:9"`. Set `frame.fps` to 24, 25, 30, 50 or 60.
The tool-level frame rate takes precedence over the explainer rate, then
defaults to 30. Video and PNG default to 1920 × 1080. SVG defaults to
640 × 360. All formats accept even 16:9 dimensions from 32 × 18 to 1920 × 1080. Use `theme: "onmars" | "material3"` and
`scheme: "light" | "dark"`. The defaults are OnMars and light.

Video is silent and uses a separate SRT track. The clock samples exactly
`n / fps`. The final sample and caption end at the authored timeline end,
including the explainer's final hold. The video encoder retries with VP8
if VP9 fails, including after encoding has started. Exports admit up to
24 scenes, 120 steps and 60 seconds of authored time. Video has a five-minute
job deadline and PNG has a 60-second job deadline. Video payloads and PNG
output are limited to 96 MiB per job. The server creates a unique
subdirectory under `outputDir` or the system temporary directory and
removes its partial files when a job is cancelled or fails. SVG stills
carry accessible names from their narration. The SVG contains resolved paint,
numeric stroke widths, and font family names. Node uses the body, display,
and monospace font advances for layout. The optional `diagnostics` field
names any font whose missing metrics were estimated. The final glyphs depend
on the fonts available to the SVG viewer.

Custom source uses the provided `defineScene` binding and the documented
Stage primitives. Chromium runs the module in an offline worker. The
browser page checks and renders the worker's primitive commands, with a
256 KiB message limit. Validation requires process memory accounting on
macOS or Linux. Chromium runs with a 64 MiB V8 old-generation heap setting,
and the server checks the browser's resident memory every 40 ms, with a
96 MiB allowance above its initial footprint and a 1 GiB total ceiling.
The source limit is 64 KiB and validation has five seconds after setup.
The validator checks ordered `[start, say]` lines, step rendering and
reduced-motion holds, token use, text bounds and accent targets. Review
the result in the intended theme and context before publishing.

```js
defineScene({
  id: 'acme/checkout',
  duration: 2,
  steps: [[0, 'Choose an item.'], [1, 'Confirm the order.']],
  build(stage) {
    stage.box({ id: 'item', x: 80, y: 120, width: 160, height: 72, label: 'Choose' });
    stage.box({ id: 'order', x: 340, y: 120, width: 160, height: 72, label: 'Confirm', hidden: true });
    stage.appear(1, 'order');
    stage.highlight(1, 'order');
  },
});
```

Primitives use the active scene tokens by default. Where supported, pass a
token reference such as `radius: "var(--ki-scene-radius)"` to choose an
explicit option. Supply text and geometric coordinates as authored data.

For measured word effects, use `highlightWord`, `underlineWord` or
`circumscribeWord`. The authoring worker cannot return `wordBounds()`
because word measurements come from the trusted browser page.

The browser integration suite uses the already-installed Chromium. Set
`KIMEN_CHROMIUM_PATH` to its executable and run from the worktree root.

```sh
KIMEN_REQUIRE_ANIMATION_BROWSER=1 KIMEN_SKIP_ANIMATION_BROWSER=0 pnpm exec nx run @kimen/mcp-server:test-browser --skipNxCache --parallel=1
```

## Serve an app catalog

Import `createKimenServer` from `@kimen/mcp-server` and pass `{ catalog }`
for discovery and guarded validation. Add `surface` with a matching offline
artifact from `@kimen/adapter-mcp-apps/surface-artifact` to serve an interactive
MCP Apps View. For native discovery, pass the effective catalog and offer from
`createNativeGenUiOffer`. Use the SDK transport to connect each server instance.
TypeScript programs use the catalog and MCP SDK declarations from their installs.

[Your components with Kimen](https://kimen.dev/docs/guides/your-components/#connect-agents-to-your-catalog)
shows a complete example and the `formatCatalogMarkdown` export for agent docs.
