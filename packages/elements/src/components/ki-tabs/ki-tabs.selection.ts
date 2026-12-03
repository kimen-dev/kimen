export interface TabRecord {
  value: string;
  disabled: boolean;
  duplicate: boolean;
}

export interface PanelRecord {
  value: string;
}

export interface PairingRecord {
  value: string;
  tabIndex: number | null;
  panelIndex: number | null;
}

export function buildPairing(tabs: TabRecord[], panels: PanelRecord[]): PairingRecord[] {
  const records = new Map<string, PairingRecord>();

  tabs.forEach((tab, tabIndex) => {
    if (tab.duplicate || records.get(tab.value)?.tabIndex !== undefined) {
      return;
    }

    records.set(tab.value, {
      value: tab.value,
      tabIndex,
      panelIndex: null,
    });
  });

  panels.forEach((panel, panelIndex) => {
    const existing = records.get(panel.value);

    if (existing) {
      existing.panelIndex ??= panelIndex;
      return;
    }

    records.set(panel.value, {
      value: panel.value,
      tabIndex: null,
      panelIndex,
    });
  });

  return [...records.values()];
}

export function resolveSelection(tabs: TabRecord[], requestedValue?: string): number | null {
  const requested = requestedValue ?? '';
  const requestedIndex = tabs.findIndex(
    (tab) => tab.value === requested && !tab.disabled && !tab.duplicate,
  );

  if (requestedIndex >= 0) {
    return requestedIndex;
  }

  const fallbackIndex = tabs.findIndex((tab) => !tab.disabled && !tab.duplicate);
  return fallbackIndex >= 0 ? fallbackIndex : null;
}

interface SelectionState {
  value: string;
  pendingValue: string;
  previousIndex?: number | undefined;
}

export function resolveTabSelectionState(
  tabs: TabRecord[],
  state: SelectionState,
  requestedValue?: string,
): { index: number | null; pendingValue: string } {
  const owns = (value: string) => tabs.some((tab) => tab.value === value && !tab.duplicate);
  const pending = requestedValue ?? state.pendingValue;
  const pendingOwned = pending !== '' && owns(pending);
  const wanted = requestedValue ?? (pendingOwned ? pending : state.value);
  const pendingValue = pendingOwned ? '' : pending;
  const previous = state.previousIndex === undefined ? undefined : tabs[state.previousIndex];

  // A retained tab may change its own value while keeping the selection.
  if (
    requestedValue === undefined &&
    !owns(wanted) &&
    previous &&
    !previous.disabled &&
    !previous.duplicate
  ) {
    return { index: state.previousIndex ?? null, pendingValue };
  }
  return { index: resolveSelection(tabs, wanted), pendingValue };
}
