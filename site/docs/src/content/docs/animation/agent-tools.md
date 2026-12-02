---
title: Agent tools and export
description: Choose and validate scenes, render SVG or PNG storyboards, and export WebM or MP4 with captions.
---

Start with the viewer's question. Use `list_scenes` to narrow the catalog and `describe_scene` to learn each field, count, timing profile, and part. Supply one `say` line per step and use the schema returned by the installed package. Put “Sample data” in the scene's `note` when it contains illustrative numbers. See the [agent installation guide](/docs/guides/connect-agents/) for the `kimen-animation` skill.

Call `validate_scene` for a scene, or `validate_explainer` for a piece. Correct the reported issues before rendering. A host that embeds an agent-authored spec can opt in to `animationCatalog` from `@kimen/catalog/animation`, including through the Kimen Animation extension for A2UI.

Pass the optional `family` filter to `list_scenes`. The deprecated aliases
`things` and `ideas` resolve to `things-and-quantities` and
`ideas-and-language`, respectively. Results use the canonical slugs.

The `textFit` section of `describe_scene` gives estimated capacities in
graphemes for the example's text fields. `validate_scene` and
`validate_explainer` estimate which text may be cut in the default theme.
Each warning gives the indexed field, slot capacity, estimated visible text
and the segment that may be cut. These estimates sum glyph advances. Browser
font shaping and kerning can change the fit near the boundary. Warnings are
advisory. Playback displays the scene without author diagnostics.

## Storyboard and video export

Use `render_storyboard` with `spec` and `format: "svg"` for standalone SVG frames with their captions. Select `format: "png"` for PNG files. The browser element's `motion="storyboard"` view displays the same authored step ends in a page.

Use `render_video` with `spec` and optional frame and size settings. It writes a WebM and SRT captions to a local job directory, and includes MP4 when the browser can encode H.264. The result names the files and reports the frame count and size. Rendering takes its frame and caption timing from the same clock as playback.

PNG, video and `validate_custom_scene` require the optional `playwright-core` peer and a local Chromium or Chrome. Set `KIMEN_CHROMIUM_PATH` when the server does not find the browser automatically. SVG storyboard output uses the Node renderer. Use the [MCP setup guide](/docs/guides/connect-agents/) to install the server.

Chromium needs a working browser sandbox. On Ubuntu, use a browser installation with sandbox support or ask your administrator to allow unprivileged user namespaces in an AppArmor profile for the executable. See [Chromium's AppArmor guidance](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md).

For authored extensions, see the [Custom scene](/docs/components/scene-custom/) contract. Pass a namespaced module to `validate_custom_scene` for preflight in the local browser.
