import { Platform } from 'react-native';
import type { TextStyle } from 'react-native';

/**
 * UIKit lays out a single-line text field from a fixed line box when the style
 * sets lineHeight: the value sits on the field's bottom edge and the field does
 * not grow with larger text. Spread this last to leave the line box to UIKit.
 */
export function singleLineInput(): Pick<TextStyle, 'lineHeight'> {
  return Platform.OS === 'ios' ? { lineHeight: undefined } : {};
}
