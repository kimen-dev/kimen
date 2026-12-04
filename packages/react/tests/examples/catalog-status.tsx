import { KiBadge } from '@kimen/react/ki-badge';
import { KiCheckbox } from '@kimen/react/ki-checkbox';
import { useState } from 'react';

export function CatalogStatus() {
  const [includeArchived, setIncludeArchived] = useState(false);

  return (
    <>
      <KiBadge>{includeArchived ? 'All entries' : 'Active entries'}</KiBadge>
      <KiCheckbox
        checked={includeArchived}
        onInput={(event) => {
          setIncludeArchived(event.currentTarget.checked);
        }}
      >
        Include archived entries
      </KiCheckbox>
    </>
  );
}
