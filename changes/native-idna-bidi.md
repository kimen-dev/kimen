---
'@kimen/react-native': patch
---

- Reject HTTP(S) hosts with a label that breaks the right-to-left rule (RFC 5893), as the WHATWG URL standard does. Source links, GenUI origin checks and URL inputs no longer accept hosts such as `abا.example`, which mixes a left-to-right start with Arabic letters, or `١ا.example`, which starts with an Arabic-Indic digit.
