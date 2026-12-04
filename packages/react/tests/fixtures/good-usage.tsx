// S4 fixture: a correctly typed usage that MUST compile.
import { KiAlert } from '../../src/ki-alert';
import { KiButton } from '../../src/ki-button';
import { KiCodeBlock } from '../../src/ki-code-block';
import { KiCopyButton } from '../../src/ki-copy-button';
import { KiTextarea } from '../../src/ki-textarea';

export const Good = () => <KiButton variant="primary">Save</KiButton>;
export const GoodEvent = () => (
  <KiAlert
    onKiDismiss={(event) => {
      event.preventDefault();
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

export const HardTextarea = () => <KiTextarea label="Notes" maxlength={3} maxlengthMode="hard" />;
