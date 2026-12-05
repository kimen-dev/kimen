import { findSubdivisionRegion } from '#kimen-shared/ki-date-picker-subdivisions';
import { setSubdivisionLookup } from '#kimen-shared/ki-date-picker-week-data';

/**
 * Enables exact CLDR subdivision validation for Calendar and Date Picker on
 * engines without locale week data. Call once before rendering the app.
 */
export function registerLocaleSubdivisions(): void {
  setSubdivisionLookup(findSubdivisionRegion);
}
