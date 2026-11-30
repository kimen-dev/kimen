# ki-transcript

Read and search a transcript synchronized with a recording.

```html
<ki-transcript heading="Design sync" searchable
  segments='[{"start":0,"end":4,"speaker":"Ana","text":"Ready to start?"},{"start":4,"end":11,"speaker":"Leo","text":"Yes, let’s begin."}]'>
</ki-transcript>
```

```html
<ki-audio id="meeting" src="/media/meeting.mp3"></ki-audio>
<ki-transcript for="meeting" src="/media/meeting.vtt" searchable></ki-transcript>
```

For a guarded MCP Apps surface, supply inline `segments`.
