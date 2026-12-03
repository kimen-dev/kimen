export interface DisclosureState {
  isOpen: () => boolean;
  close: (initializing: boolean) => void;
}

export function reconcileOpenDisclosure(
  member: DisclosureState,
  peers: Iterable<DisclosureState>,
  initializing: boolean,
): void {
  if (!member.isOpen()) return;
  for (const peer of peers) {
    if (peer.isOpen()) {
      member.close(initializing);
      return;
    }
  }
}

export function closeOpenDisclosures(peers: Iterable<DisclosureState>): void {
  for (const peer of peers) {
    if (peer.isOpen()) peer.close(false);
  }
}

export function keepFirstOpenDisclosure(
  members: Iterable<DisclosureState>,
  exclusive: boolean,
  initializing: boolean,
): void {
  let keptOpen = false;
  for (const member of members) {
    if (!exclusive || !member.isOpen()) continue;
    if (keptOpen) member.close(initializing);
    keptOpen = true;
  }
}
