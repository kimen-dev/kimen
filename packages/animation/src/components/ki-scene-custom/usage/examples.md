Register `acme/checkout` with `defineScene()` before mounting the element.

```html
<ki-scene-custom type="acme/checkout" autoplay="false">
  <script type="application/json">
    {"type":"acme/checkout","data":{},"say":["Check the cart.","Place the order."]}
  </script>
</ki-scene-custom>
```
