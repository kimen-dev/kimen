import { createGenUiStream, KiGenUiView } from '@kimen/react-native/genui';
import type { GenUiOptions, KiGenUiViewProps } from '@kimen/react-native/genui';
import { nativeGenUiRegistry } from '@kimen/react-native/genui/all';

type Options = Omit<GenUiOptions, 'registry'>;

// Shared parity fixtures exercise the opt-in aggregate entry. Registry tests
// exercise independent, explicitly selected components through the core.
export function TestGenUiView({
  options,
  ...props
}: Omit<KiGenUiViewProps, 'options'> & { readonly options?: Options }) {
  return <KiGenUiView {...props} options={{ ...options, registry: nativeGenUiRegistry }} />;
}

export function createTestGenUiStream(
  options?: Options & { readonly actions?: readonly string[] },
) {
  return createGenUiStream({ ...options, registry: nativeGenUiRegistry });
}
