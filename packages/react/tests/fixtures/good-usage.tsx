// S4 fixture: a correctly typed usage that MUST compile.
import { KiAlert } from '../../src/ki-alert';
import { KiButton } from '../../src/ki-button';
import { KiDialog } from '../../src/ki-dialog';
import { KiCodeBlock } from '../../src/ki-code-block';
import { KiConversationList } from '../../src/ki-conversation-list';
import { KiCopyButton } from '../../src/ki-copy-button';
import { KiFileCard } from '../../src/ki-file-card';
import { KiTextarea } from '../../src/ki-textarea';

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

export const HardTextarea = () => <KiTextarea label="Notes" maxlength={3} maxlengthMode="hard" />;

export const ConversationHistory = () => (
  <KiConversationList
    current="release"
    items={[
      {
        id: 'release',
        title: 'Release notes',
        updated: 0,
        href: '/release',
        metadata: '4 Dec · Ada',
      },
    ]}
  />
);

export const LocalFileCard = ({ file }: { file: File }) => (
  <KiFileCard name={file.name} thumbnailBlob={file} />
);
