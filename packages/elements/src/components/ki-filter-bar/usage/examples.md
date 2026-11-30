# Filter runs by status and time

```html
<ki-filter-bar id="filters" label="Filter runs" search-label="Search runs"></ki-filter-bar>
<script type="module">
  const bar = document.querySelector('#filters');
  bar.filters = [
    {
      key: 'status',
      label: 'Status',
      multiple: true,
      options: [
        { value: 'passed', label: 'Passed' },
        { value: 'failed', label: 'Failed' },
      ],
    },
  ];
  bar.timeRanges = [
    { value: 'all', label: 'Any time' },
    { value: 'week', label: 'Last 7 days' },
  ];
  bar.value = { status: ['failed'] };
  bar.addEventListener('ki-filter-change', ({ detail }) => {
    bar.results = updateRuns(detail.value);
  });
</script>
```

`updateRuns` is the application's data filter and returns the number of matches. Clearing restores an empty search and the first time range.

In HTML and guarded specs, provide the same data in the `filters`, `time-ranges` and `value` attributes as JSON strings.

Five or fewer time ranges use a segmented track. Use the same options format for longer lists, which render as a select.
