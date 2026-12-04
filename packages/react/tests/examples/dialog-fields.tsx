import { type ComponentRef, type SyntheticEvent, useId, useRef, useState } from 'react';
import { KiDialog } from '@kimen/react/ki-dialog';

export function DialogFields() {
  const dialog = useRef<ComponentRef<typeof KiDialog>>(null);
  const formId = useId();
  const [savedTitle, setSavedTitle] = useState('');

  function onSubmit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault();
    const title = new FormData(event.currentTarget).get('title');
    if (typeof title === 'string') setSavedTitle(title);
    void dialog.current?.close();
  }

  return (
    <>
      <button type="button" onClick={() => void dialog.current?.show()}>
        Edit decision
      </button>
      <KiDialog ref={dialog} data-testid="decision-dialog" heading="Edit decision">
        <form id={formId} onSubmit={onSubmit}>
          <label>
            Title
            <input name="title" required />
          </label>
        </form>
        <button slot="footer" type="submit" form={formId}>
          Save
        </button>
      </KiDialog>
      <output aria-label="Saved decision">{savedTitle}</output>
    </>
  );
}
