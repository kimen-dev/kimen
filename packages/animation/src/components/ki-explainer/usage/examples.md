# Explainer examples

## Play a two-part explanation

```html
<ki-explainer autoplay="false" loop="false">
  <script type="application/json">
    {
      "title": "From code to release",
      "locale": "en",
      "frame": { "aspect": "16:9", "fps": 30 },
      "scenes": [
        {
          "type": "process",
          "data": { "items": [{ "label": "Code" }, { "label": "Build" }] },
          "say": ["Write the change.", "Compile the output.", "The build is ready."]
        },
        {
          "type": "process",
          "transition": "fade",
          "data": { "items": [{ "label": "Review" }, { "label": "Release" }] },
          "say": ["Review the change.", "Publish the build.", "The release is live."]
        }
      ]
    }
  </script>
</ki-explainer>
```

## Show the same spec as stills

```js
const explainer = document.querySelector('ki-explainer');
explainer.motion = 'storyboard';
```
