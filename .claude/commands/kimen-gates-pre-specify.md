---
description: Select the directory for the enclosing Kimen Spec Kit specification
---

Use the enclosing `/speckit-specify` feature description to choose its short
name. Run the following from the repository root with that name as one argument.
Pass through any `SPECIFY_FEATURE_DIRECTORY` the user supplied, including one
provided as an argument or configuration in the enclosing request.

```sh
bash scripts/specs/pre-specify.sh '<short-name>'
```

Use `SPECIFY_FEATURE_DIRECTORY` from the JSON result as the explicit directory
input to the enclosing `/speckit-specify` command. Carry the value into the
enclosing command's context before its directory-resolution step. Surface any
lookup warning. The allocator selects a path. Spec Kit creates the spec and
writes its feature state. This hook does not create or switch branches.

If the allocator exits non-zero, supplies invalid JSON or a missing directory,
or Node is unavailable, the script prints a warning and returns no directory.
Surface the warning and continue with the enclosing skill's normal directory
resolution, honoring any explicit directory the user supplied.
