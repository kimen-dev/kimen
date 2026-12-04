// S4 fixture: a correctly typed usage that MUST compile.
import { KiAlert } from '../../src/ki-alert';
import { KiButton } from '../../src/ki-button';
import { KiDialog } from '../../src/ki-dialog';

export const Good = () => <KiButton variant="primary">Save</KiButton>;
export const GoodEvent = () => (
  <KiAlert
    onKiDismiss={(event) => {
      event.preventDefault();
    }}
  />
);

export const DialogEvents = (onOpening: (id: number) => void) => (
  <KiDialog
    heading="Review changes"
    description="Check the draft before sharing."
    onKiOpen={({ detail }) => {
      onOpening(detail.openingId);
    }}
    onKiClose={({ detail }) => {
      if (detail.openingId !== undefined) onOpening(detail.openingId);
    }}
  />
);
