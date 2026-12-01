# Intersection

Explain what belongs only to two different sets and what they share. Use a table to compare several sets or Versus to compare by criteria.

Name both sets and their intersection. Give the left, right and shared regions 2–6 labels each. Use four captions to introduce the sets, show them moving closer, reveal the shared labels and name the intersection.

```html
<ki-scene-venn autoplay="false">
  <script type="application/json">
    {
      "type": "venn",
      "data": {
        "a": {
          "name": "Design",
          "items": [
            "Color",
            "Type"
          ]
        },
        "b": {
          "name": "Code",
          "items": [
            "Logic",
            "Tests"
          ]
        },
        "shared": [
          "Tokens",
          "Components"
        ],
        "name": "Design system"
      },
      "say": [
        "Two worlds: design and code.",
        "They move closer...",
        "...and what they share sits in the middle: tokens and components.",
        "That intersection is a design system."
      ]
    }
  </script>
</ki-scene-venn>
```
