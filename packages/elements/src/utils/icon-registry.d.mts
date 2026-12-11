export function getIcon(name: string): string | undefined;
export function registerIcon(name: string, markup: string): void;
export function subscribeIcons(listener: (name: string) => void): () => void;
