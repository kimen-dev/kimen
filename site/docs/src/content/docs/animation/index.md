---
title: Animation
description: Render a validated Kimen scene, multi-scene explainer, storyboard, or video.
---

Kimen Animation turns `{ type, data, say }` into deterministic, narrated scenes. Use the scene family pages to choose an explanation and open the scene's examples, data contract, and styling API.

- [Things and quantities](/docs/animation/things-and-quantities/)
- [Compare and compose](/docs/animation/compare-and-compose/)
- [Time and change](/docs/animation/time-and-change/)
- [Mechanisms](/docs/animation/mechanisms/)
- [Ideas and language](/docs/animation/ideas-and-language/)
- [Systems and chance](/docs/animation/systems-and-chance/)
- [Code and AI](/docs/animation/code-and-ai/)
- [Video pieces](/docs/animation/video-pieces/)

## Play a scene or a piece

Install `@kimen/animation` and `@kimen/tokens`. Load the Kimen token stylesheet and register the component by its subpath, or register the [Animation loader](https://github.com/kimen-dev/kimen/tree/main/packages/animation). Load the Material 3 token sheet on hosts using that theme.

Use [Explainer](/docs/components/explainer/) for an ordered piece with a 16:9 frame, locale, and cuts or fades. Set `motion="storyboard"` on a scene or explainer for one still and caption per authored step. The player follows the user's motion preference in its default mode.

- [Agent workflow and export tools](/docs/animation/agent-tools/).
- [Custom scene authoring](/docs/components/scene-custom/).
