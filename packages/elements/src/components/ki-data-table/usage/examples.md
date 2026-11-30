## A grid with row actions

```html
<ki-data-table
  caption="Deployments"
  search-label="Search deployments"
  selectable
  row-actions='["Inspect","Re-run"]'
  bulk-actions='["Re-run"]'
  columns='[{"key":"service","label":"Service","sortable":true},{"key":"status","label":"Status","type":"status"}]'
  rows='[{"id":"billing","service":"Billing API","status":"Passed"}]'
  tones='{"Passed":"success"}'
></ki-data-table>
```

Listen for `ki-row-action` to receive the action name and the record key.
Use `ki-selection-change` to track selected keys across visible pages.

## React to server queries

```js
const table = document.querySelector('ki-data-table');
table.server = true;
table.total = 250;
table.addEventListener('ki-query-change', async ({ detail }) => {
  table.loading = true;
  try {
    const page = await loadDeploymentPage(detail);
    table.rows = page.rows;
    table.total = page.total;
  } finally {
    table.loading = false;
  }
});
```

## Bind guarded actions

Use JSON text for `columns` and `rows`. Column types and formats are closed
and records contain only scalar values or numeric trend arrays.

```json
{
  "version": 1,
  "actions": ["inspect", "record-selection"],
  "root": {
    "component": "ki-data-table",
    "props": {
      "caption": "Deployments",
      "columns": "[{\"key\":\"service\",\"label\":\"Service\"}]",
      "rows": "[{\"id\":\"billing\",\"service\":\"Billing API\"}]",
      "selectable": true,
      "activatable": true
    },
    "action": {
      "ki-row-activate": "inspect",
      "ki-selection-change": "record-selection"
    }
  }
}
```
