# Using ki-plan-step

Expose the state and optional detail of a step in an assistant plan.

Use as a direct child of `ki-plan`. Supply the step text as a property or through the default slot. The status has a text equivalent for assistive technology.

```html
<ki-plan heading="Report"><ki-plan-step state="running" detail="Reading the daily runs">Read the files</ki-plan-step></ki-plan>
```
