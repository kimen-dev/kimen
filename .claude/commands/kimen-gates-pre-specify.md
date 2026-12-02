---
description: Select the directory for the enclosing Kimen Spec Kit specification
---

Use the enclosing `/speckit-specify` feature description to choose its short
name. Run the following from the repository root with that name as one argument.
Pass through any `SPECIFY_FEATURE_DIRECTORY` the user supplied, including one
provided as an argument or configuration in the enclosing request.

```sh
node scripts/specs/allocate.mjs '<short-name>'
```

Use `SPECIFY_FEATURE_DIRECTORY` from the JSON result as the explicit directory
input to the enclosing `/speckit-specify` command. Carry the value into the
enclosing command's context before its directory-resolution step. Surface any
lookup warning. The allocator selects a path. Spec Kit creates the spec and
writes its feature state. This hook does not create or switch branches.
