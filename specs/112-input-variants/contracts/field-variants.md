# Text field extension

| Host API | Values | Default |
| --- | --- | --- |
| `appearance` | `default`, `outlined`, `filled` | `default`, the theme's current appearance |
| `minlength` | Nonnegative integer | Unbounded |
| `maxlength` | Nonnegative integer | Unbounded |
| `maxlength-mode` (textarea) | `soft`, `hard` | `soft` |
| `show-count` | Boolean | `false` |
| `maxlength-error-text` (textarea) | Over-limit message; `{max}` stands for the maximum | English message |

`ki-input` retains its existing start and end slots. Both controls keep
their visible label above the field. For an enabled count, the `count` part
displays the current length and maximum at the logical end of the help or
error row. The accessible description combines the message and count.

The input enforces native entry constraints. On the web, hard mode forwards
`maxlength` to the inner textarea, and the browser applies it to edits. Soft
mode permits edits over the maximum, exposes `validity.tooLong` and
`aria-invalid`, and blocks validated submission until corrected. Reset
restores the initial value and updates validity and the count.
