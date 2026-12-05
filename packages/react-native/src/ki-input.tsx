import type { ReactElement } from 'react';
import type { TextInputProps } from 'react-native';

import { markInteractive } from './interactive-mark.js';
import { resolveKiInputProps } from './generated/ki-input.js';
import type { KiInputProps } from './generated/ki-input.js';
import { TextField } from './text-field.js';

export type { KiInputProps } from './generated/ki-input.js';

const keyboards = {
  email: 'email-address',
  tel: 'phone-pad',
  url: 'url',
} satisfies Partial<Record<NonNullable<KiInputProps['type']>, TextInputProps['keyboardType']>>;

export function KiInput(props: KiInputProps): ReactElement {
  const options = resolveKiInputProps(props);
  const { type, showCount, provided, ...field } = options;
  const keyboardType =
    type === 'email' || type === 'tel' || type === 'url' ? keyboards[type] : 'default';
  return (
    <TextField
      {...field}
      valueProvided={provided.value}
      tag="ki-input"
      type={type}
      showCount={showCount === true}
      keyboardType={keyboardType}
      secureTextEntry={type === 'password'}
      search={type === 'search'}
    />
  );
}

markInteractive(KiInput);
