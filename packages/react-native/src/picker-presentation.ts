import { useLayoutEffect, useMemo } from 'react';

/** Retire each presentation before enqueuing the React update that hides it. */
export function usePickerPresentation(key: boolean | string | object | undefined): {
  active: () => boolean;
  retire: () => void;
} {
  const opening = useMemo(() => (key ? { active: false } : undefined), [key]);
  useLayoutEffect(() => {
    if (!opening) return;
    opening.active = true;
    return () => {
      opening.active = false;
    };
  }, [opening]);

  return {
    active: () => opening?.active === true,
    retire: () => {
      if (opening) opening.active = false;
    },
  };
}
