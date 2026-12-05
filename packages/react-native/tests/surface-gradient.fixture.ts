import type { ViewStyle } from 'react-native';

export const gradient = {
  angle: 90,
  stops: [
    { color: '#446688', offset: 0 },
    { color: '#7799bb', offset: 1 },
  ],
};

export const backgroundImage = [
  {
    type: 'linear-gradient',
    direction: '90deg',
    colorStops: [
      { color: '#446688', positions: ['0%'] },
      { color: '#7799bb', positions: ['100%'] },
    ],
  },
] satisfies ViewStyle['experimental_backgroundImage'];
