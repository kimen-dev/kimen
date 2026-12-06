import { useState } from 'react';

interface NativeFocus {
  focused: boolean;
  focusEvents: { onFocus: () => void; onBlur: () => void };
}

/** Paint or pause only in response to a focus signal delivered by the native host. */
export function useNativeFocus(enabled = true, onChange?: (focused: boolean) => void): NativeFocus {
  const [hasFocus, setHasFocus] = useState(false);
  if (!enabled && hasFocus) setHasFocus(false);

  function setFocused(focused: boolean): void {
    if (focused && !enabled) return;
    setHasFocus(focused);
    onChange?.(focused);
  }

  return {
    focused: enabled && hasFocus,
    focusEvents: {
      onFocus: () => {
        setFocused(true);
      },
      onBlur: () => {
        setFocused(false);
      },
    },
  };
}
