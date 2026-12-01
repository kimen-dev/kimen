# Exchange

Show two or three actors sending two to six labeled messages along lifelines. Use Process for one actor taking successive steps, or Network for many actors and arbitrary routes.

Use one narration line to introduce the actors, then one per message. At six messages, describe the last two together. Two actors alternate directions. With three actors, the three routes repeat in this order: middle to right, left to right, and right to middle.

```json
{
  "type": "exchange",
  "data": {
    "actors": [
      {
        "label": "You"
      },
      {
        "label": "App"
      },
      {
        "label": "Server",
        "note": "authorization"
      }
    ],
    "messages": [
      "Asks for access",
      "You sign in",
      "Token"
    ]
  },
  "say": [
    "Three actors: you, the app and the authorization server.",
    "The app never asks for your password: it sends you to the server.",
    "Only there do you sign in.",
    "In the end, the app gets a token with limited permissions."
  ]
}
```
