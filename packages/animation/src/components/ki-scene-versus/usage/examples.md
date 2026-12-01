# Versus

Compare two options against the same criteria. Use Ranking for more than two options or Before and after for two states of one subject.

Supply the option names and 2–6 criterion rows, each with a response for both options. Use 4, 5, 6, 6 or 6 captions for 2, 3, 4, 5 or 6 rows, respectively. A shared cue can introduce two rows.

```html
<ki-scene-versus autoplay="false">
  <script type="application/json">
    {
      "type": "versus",
      "data": {
        "left": "REST",
        "right": "GraphQL",
        "rows": [
          {
            "criterion": "Requests per view",
            "left": "Several",
            "right": "One"
          },
          {
            "criterion": "Response shape",
            "left": "Set by the server",
            "right": "Asked by the client"
          },
          {
            "criterion": "HTTP caching",
            "left": "Direct",
            "right": "Takes work"
          }
        ]
      },
      "say": [
        "Two ways to ask a server for data.",
        "To draw a view, REST often needs several requests; GraphQL, one.",
        "In REST the server sets the response shape; in GraphQL, the client.",
        "HTTP caching is direct in REST and takes more work in GraphQL.",
        "Neither wins at everything: it depends on what you care about."
      ]
    }
  </script>
</ki-scene-versus>
```
