export const BADGE_HTML = '<ki-badge tone="success">Ready</ki-badge>';

export const input = '<ki-input label="Topic" value="Kimen"></ki-input>';
export const inputFalse = '<ki-input label="Topic" value="Kimen" disabled="false"></ki-input>';
export const alert = '<ki-alert tone="danger" heading="Notice">Check the settings.</ki-alert>';
export const card = '<ki-card heading="Settings">Account preferences</ki-card>';
const button = '<ki-button>Save</ki-button>';
// The registrations and initial markup follow the same settings route as size.
export const routeComponents = [
  button,
  input,
  '<ki-select label="Region"><ki-option value="eu">Europe</ki-option></ki-select>',
  '<ki-checkbox>Notifications</ki-checkbox>',
  '<ki-dialog heading="Confirm">Confirm settings</ki-dialog>',
  card,
  '<ki-tabs><ki-tab value="general">General</ki-tab><ki-tab-panel value="general">Account</ki-tab-panel></ki-tabs>',
  alert,
  '<ki-toast>Settings saved</ki-toast>',
  '<ki-table><table><thead><tr><th>Setting</th></tr></thead><tbody><tr><td>Language</td></tr></tbody></table></ki-table>',
];
export const referenceRoute = routeComponents.join('');
export const fixtures = {
  button,
  mixed: `<section>${BADGE_HTML}${card}${input}${alert}${button}</section>`,
  dialog: `<ki-dialog heading="Preferences">${input}${alert}${button}</ki-dialog>`,
};

export const subdivisionWeek = `<ki-calendar locale="en-GB-u-rg-usca" view="week" date="2026-11-18">
  <ki-calendar-event event-id="release" heading="Release" start="2026-11-15T14:30"></ki-calendar-event>
  <ki-calendar-event event-id="outside" heading="Next release" start="2026-11-22T14:30"></ki-calendar-event>
</ki-calendar>`;
