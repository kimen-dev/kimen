import { useState } from 'react';
import { KiSwitch } from '@kimen/react/ki-switch';

export function Notifications() {
  const [enabled, setEnabled] = useState(false);
  return (
    <KiSwitch
      checked={enabled}
      onInput={(event) => {
        setEnabled(event.currentTarget.checked);
      }}
    >
      Email notifications
    </KiSwitch>
  );
}
