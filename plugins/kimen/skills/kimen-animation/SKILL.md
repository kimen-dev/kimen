---
name: kimen-animation
description: Turn an explanation into validated Kimen scenes, an explainer, a storyboard, or a video. Use when the viewer asks to explain a subject through motion or still frames.
---

# Kimen Animation

Use the [Animation package documentation](https://kimen.dev/docs/animation/) as the source of truth for public contracts, setup, and tool inputs. Use the [scene choice table](references/scene-choice.md) to choose from the 52 catalog scenes.

## From question to animation

1. Write the viewer's question in one sentence. Pick the scene that answers it. For a piece, start with two to four scenes and give each scene a distinct job. Use `list_scenes` to discover the installed catalog when available.
2. Call `describe_scene` for each selected type. Use its defined fields, count ranges, step profiles, and example. If the MCP server is unavailable, use the linked scene documentation or `@kimen/catalog/animation`.
3. Supply `type`, `data`, and exactly one `say` line per step for the selected count. Use real source values and short labels. Mark illustrative numbers as sample data in the scene's `note` when the schema exposes it. Choose a scene with a suitable disclosure field or put the disclosure in `say` if needed. Keep the narration in the order the picture changes.
4. Call `validate_scene`, or `validate_explainer` for a piece. Correct every issue and validate the final payload again. The package and catalog validators are the fallback when the tool is unavailable.
5. Use `ki-scene-<type>` for one web scene or `ki-explainer` for a piece. Use `motion="storyboard"` on the web or `render_storyboard` for files or stills. Use `render_video` for a video edit.

Keep geometry and motion in the supplied scene. For an explainer, supply a title, optional BCP 47 locale, a 16:9 frame and the scene array. Use each scene's count range and text limits, typically up to 60 characters for a field. Use the captions as short spoken clauses. A scene can request a fade into the next scene. The default transition is a cut.

For a piece, a title card can establish context, followed by a scene for scale or comparison, a mechanism scene, and a key phrase or checklist. When the viewer needs exact values, many series, or interactive inspection, choose a chart, stat, or diagram alongside the scene.

## Theme changes

1. Set `data-ki-theme` and `data-ki-color-scheme` on the host or a wrapper.
2. Override documented `--ki-scene-*` tokens on the narrowest applicable host.
3. Use a documented `::part(...)` and its scene tokens for a local paint override.
4. Adjust `data`, `say`, or `locale` when the change is content.
5. Adjust the documented motion tokens for tempo, hold, easing, rise, dim, and transition. Preserve reduced-motion behavior.

## MCP tools

| Tool | Use |
| --- | --- |
| `list_scenes` | Discover the scene types, families, and viewer questions. |
| `describe_scene` | Read fields, counts, timing, parts, and an example. |
| `validate_scene` | Check a scene spec and locate field issues. |
| `validate_explainer` | Check a piece and locate invalid scenes or frame fields. |
| `render_storyboard` | Get one still and caption per step. SVG runs in Node, while PNG uses the local browser. |
| `render_video` | Export WebM and SRT, with MP4 when the local browser exposes an H.264 encoder. |
| `validate_custom_scene` | Check a namespaced authored module when an installed scene cannot express the requested behavior. |

PNG, video and custom-module validation require the optional `playwright-core` peer and local Chromium or Chrome. Use only a destination authorized for the requested export.
