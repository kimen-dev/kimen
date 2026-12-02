# Tree

Explain a hierarchy that opens one level at a time. Choose Network for dependencies that run across branches, or a list for independent items.

Supply 2–9 labels in this order: root, two children, first child’s descendant, three descendants of the second child, then two descendants of the middle branch. Narrate three beats for 2–4 nodes, four for 5–7, and five for 8–9.

```js
import { defineCustomElement } from '@kimen/animation/ki-scene-tree';
defineCustomElement();
```

```html
<ki-scene-tree autoplay="false" motion="reduced">
  <script type="application/json">
    {
      "type": "tree",
      "data": {
        "nodes": [
          "html",
          "head",
          "body",
          "title",
          "header",
          "main",
          "footer",
          "article",
          "aside"
        ]
      },
      "say": [
        "The root of the document: html.",
        "It opens into two branches: head and body.",
        "body holds header, main and footer.",
        "We step into main: article and aside.",
        "Each level opens only when needed."
      ]
    }
  </script>
</ki-scene-tree>
```
