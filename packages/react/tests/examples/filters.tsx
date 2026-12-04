import { useId, useState } from 'react';
import { KiInput } from '@kimen/react/ki-input';
import { KiPopover } from '@kimen/react/ki-popover';

export function Filters() {
  const triggerId = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button id={triggerId} type="button">
        Filters
      </button>
      <KiPopover
        for={triggerId}
        label="Incident filters"
        open={open}
        onKiOpen={() => {
          setOpen(true);
        }}
        onKiClose={() => {
          setOpen(false);
        }}
      >
        <KiInput label="Owner" />
      </KiPopover>
    </>
  );
}
