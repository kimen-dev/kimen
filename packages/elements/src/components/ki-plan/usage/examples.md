# Using ki-plan

Show ordered assistant work and optionally request approval before it runs.

Pass a new `steps` array when progress changes, or update individual `ki-plan-step` children. Running steps are announced politely. A proposal with valid steps emits `ki-plan-approve`, `ki-plan-edit` or `ki-plan-reject`. Bind guarded actions by event. The application owns the plan state.

```html
<ki-plan heading="Report" state="running"><ki-plan-step state="done">Read the runs</ki-plan-step><ki-plan-step state="running" detail="Grouping by service">Chart failures</ki-plan-step><ki-plan-step>Write the summary</ki-plan-step></ki-plan>
```
