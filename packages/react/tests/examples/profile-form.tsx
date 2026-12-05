import { type SyntheticEvent, useRef, useState } from 'react';
import { KiButton } from '@kimen/react/ki-button';
import { KiIcon } from '@kimen/react/ki-icon';
import { KiIconButton } from '@kimen/react/ki-icon-button';
import { KiInput } from '@kimen/react/ki-input';
import '@kimen/elements/icons/save';

export function ProfileForm() {
  const form = useRef<HTMLFormElement>(null);
  const [submission, setSubmission] = useState('');

  function onSubmit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget, event.nativeEvent.submitter);
    const name = data.get('name');
    const intent = data.get('intent');
    if (typeof name === 'string') {
      setSubmission(`${name} (${typeof intent === 'string' ? intent : 'No submitter intent'})`);
    }
  }

  return (
    <form
      ref={form}
      onSubmit={onSubmit}
      onReset={() => {
        setSubmission('');
      }}
    >
      <KiInput name="name" label="Name" required />
      <KiButton type="submit" name="intent" value="save">
        Save
      </KiButton>
      <KiIconButton label="Save profile" onClick={() => form.current?.requestSubmit()}>
        <KiIcon name="save" />
      </KiIconButton>
      <button type="reset">Reset</button>
      <output aria-label="Last submission">{submission}</output>
    </form>
  );
}
