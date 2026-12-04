import { type ComponentRef, useRef } from 'react';
import { KiOption } from '@kimen/react/ki-option';
import { KiSelect } from '@kimen/react/ki-select';

export function CountryPicker() {
  const select = useRef<ComponentRef<typeof KiSelect>>(null);
  return (
    <>
      <button type="button" onClick={() => select.current?.focus({ preventScroll: true })}>
        Focus country picker
      </button>
      <KiSelect ref={select} label="Country">
        <KiOption value="es">Spain</KiOption>
        <KiOption value="fr">France</KiOption>
      </KiSelect>
    </>
  );
}
