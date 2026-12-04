// S4 fixture: a correctly typed usage that MUST compile.
import { KiAlert } from '../../src/ki-alert';
import { KiButton } from '../../src/ki-button';
import { KiDialog } from '../../src/ki-dialog';
import { KiCodeBlock } from '../../src/ki-code-block';
import { KiCopyButton } from '../../src/ki-copy-button';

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

export const GoodClipboard = ({
  writeClipboard,
}: {
  writeClipboard: (value: string) => void | Promise<void>;
}) => (
  <>
    <KiCodeBlock writeClipboard={writeClipboard}>source</KiCodeBlock>
    <KiCopyButton writeClipboard={writeClipboard} value="source" />
  </>
);
