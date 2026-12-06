import { requireNativeModule } from 'expo';

interface ExpoClipboard {
  setStringAsync(value: string, options: Record<string, never>): Promise<boolean>;
}

export async function writeClipboard(value: string): Promise<void> {
  // SDK 58 includes ExpoClipboard in Expo Go on iOS and Android.
  const clipboard = requireNativeModule<ExpoClipboard>('ExpoClipboard');
  if (!(await clipboard.setStringAsync(value, {}))) throw new Error('Clipboard write failed');
}
