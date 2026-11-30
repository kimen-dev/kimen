# Using ki-workflow-node

Place direct step declarations in reading order. Give every step a stable ID and use the same IDs in the connections.

```html
<ki-workflow label="Ticket triage" edges='[{"from":"ticket","to":"route"}]'>
  <ki-workflow-node step-id="ticket" type="Trigger" x="0" y="0" status="done">
    New ticket
  </ki-workflow-node>
  <ki-workflow-node step-id="route" type="Agent" x="184" y="0"
    heading="Choose queue" status="running"></ki-workflow-node>
</ki-workflow>
```

Supply `heading` in a guarded UI spec. Localize status labels on `ki-workflow` for all embedded steps, or supply `status-text` for an individual step.
