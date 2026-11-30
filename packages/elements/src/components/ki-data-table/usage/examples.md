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
let latestRequest = 0;
table.addEventListener('ki-query-change', async ({ detail }) => {
  const request = ++latestRequest;
  table.loading = true;
  try {
    const page = await loadDeploymentPage(detail);
    if (request === latestRequest) {
      table.total = page.total;
      table.rows = [...page.rows];
    }
  } catch (error) {
    if (request === latestRequest) showDeploymentError(error);
  } finally {
    if (request === latestRequest) table.loading = false;
  }
});
```

Assign the response total and a fresh rows array together, even for an
empty page. The range, row indexes and sort indicator stay with the
displayed page until its replacement arrives. If a positive total makes
the requested page unavailable, the table requests the last available page.

## Bind guarded actions

Use JSON text for `columns` and `rows`. Column types and formats are closed
and records contain only scalar values or numeric trend arrays. Guarded
specs accept up to 20 columns, 500 inline rows, 100 records per page and
8 actions in each row menu.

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


Actions receive `key` for row activation, `keys` for selection changes,
and the menu or bulk action's `action` label alongside the corresponding
key or keys. Each string is limited to 128 UTF-16 code units and the keys
array to 100 entries. Use short stable IDs and keep selection batches
within those limits when binding guarded actions.
