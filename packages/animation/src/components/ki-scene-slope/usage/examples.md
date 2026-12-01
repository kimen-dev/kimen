# Slope chart

Compare measurements for the same items at two moments. Use Trend for a series of moments or Before and after for a single qualitative change.

Supply two headers, 2–6 pairs and four captions. Write a left endpoint as `Home  3.2 s` and a right endpoint as `1.2 s  Home`. Separate the label and signed or unsigned decimal by at least two spaces. Use the same unit throughout or omit it throughout. Each number can have up to seven integer digits and eight fractional digits.

```html
<ki-scene-slope autoplay="false">
  <script type="application/json">
    {
      "type": "slope",
      "data": {
        "left": "Before",
        "right": "After",
        "rows": [
          {
            "left": "Home  3.2 s",
            "right": "1.2 s  Home"
          },
          {
            "left": "Catalog  2.8 s",
            "right": "1.5 s  Catalog"
          },
          {
            "left": "Product  2.4 s",
            "right": "0.9 s  Product"
          },
          {
            "left": "Cart  2.0 s",
            "right": "1.8 s  Cart"
          },
          {
            "left": "Checkout  1.6 s",
            "right": "2.4 s  Checkout"
          },
          {
            "left": "Profile  1.2 s",
            "right": "0.6 s  Profile"
          }
        ],
        "note": "Sample data"
      },
      "say": [
        "Load time of six pages, before optimizing.",
        "After: each line joins the before with the after.",
        "Almost all go down.",
        "Checkout, though, gets worse."
      ]
    }
  </script>
</ki-scene-slope>
```
