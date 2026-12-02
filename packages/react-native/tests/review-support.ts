import { jest } from '@jest/globals';
import { Platform } from 'react-native';
import { tokens as accordion } from '@kimen/react-native/theme/onmars/ki-accordion';
import { tokens as buttonGroup } from '@kimen/react-native/theme/onmars/ki-button-group';
import { tokens as details } from '@kimen/react-native/theme/onmars/ki-details';
import { tokens as pageHeader } from '@kimen/react-native/theme/onmars/ki-page-header';
import { tokens as step } from '@kimen/react-native/theme/onmars/ki-step';
import { tokens as stepper } from '@kimen/react-native/theme/onmars/ki-stepper';
import { tokens as tab } from '@kimen/react-native/theme/onmars/ki-tab';
import { tokens as tabPanel } from '@kimen/react-native/theme/onmars/ki-tab-panel';
import { tokens as tabs } from '@kimen/react-native/theme/onmars/ki-tabs';

export const navigationGroups = [
  accordion,
  buttonGroup,
  details,
  pageHeader,
  step,
  stepper,
  tab,
  tabPanel,
  tabs,
];

export function android(): void {
  jest.replaceProperty(Platform, 'OS', 'android');
}
