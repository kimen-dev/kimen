# `ki-link` public contract

| Property | Default | Behavior |
| --- | --- | --- |
| `href` | Required in guarded surfaces | Native anchor destination in attribute mode. |
| `variant` | `primary` | Accent ink. `neutral` selects body ink. |
| `underline` | `always` | Visible in running text. `hover` is for standalone navigation. |
| `external` | `false` | Sets `target="_blank"`, adds `noopener`, displays the external icon and announces the new-tab behavior. |
| `external-label` | `(opens in a new tab)` | Localizable announcement appended to the link name in external mode. |
| `download`, `target`, `rel` | Browser defaults | Native anchor settings. |

For script-free HTML, place a native `<a href>` directly in the default
slot. It supplies its own navigation attributes, accessible name, and
content. In this mode, the host applies `variant` and `underline`.

In attribute mode, the default slot provides the visible link text and
accessible name, and the `link` part exposes the internal anchor. Both modes
inherit text metrics from their context and use native keyboard focus and
activation.

The guarded catalog uses its URL policy for `href`. The link declares no
actions.
