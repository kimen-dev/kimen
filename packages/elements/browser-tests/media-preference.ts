// WebKit re-evaluates media queries in mounted shadow roots asynchronously.
// Under runner load, computed styles can lag beyond Vitest's default 1 s poll.
export const mediaPreferencePollOptions = { timeout: 3000 };
