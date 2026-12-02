# Execution trace

Follow a cursor, the recorded variable values, and the final output of one run. Use Call stack for nested calls and Code and formula for a change between revisions.

Supply two to six code lines and two to six variable names. Supply four snapshots to show values before the output beat. Each snapshot gives a zero-based code line and one value per variable. An empty value leaves the row’s value blank. Supply five narration lines.

```json
{
  "type": "trace",
  "data": {
    "code": [
      "let total = 0",
      "for (const p of [5, 10, 20]) {",
      "  total += p",
      "}",
      "console.log(total)"
    ],
    "varsTitle": "Variables",
    "vars": [
      "total",
      "p"
    ],
    "outTitle": "Output",
    "output": "35",
    "snapshots": [
      {
        "line": 0,
        "values": [
          "0",
          ""
        ]
      },
      {
        "line": 2,
        "values": [
          "5",
          "5"
        ]
      },
      {
        "line": 2,
        "values": [
          "15",
          "10"
        ]
      },
      {
        "line": 2,
        "values": [
          "35",
          "20"
        ]
      }
    ]
  },
  "say": [
    "It starts: total is 0.",
    "First pass: p is 5 and total becomes 5.",
    "Second: p is 10 and total, 15.",
    "Third: p is 20 and total, 35.",
    "It leaves the loop and prints 35."
  ]
}
```
