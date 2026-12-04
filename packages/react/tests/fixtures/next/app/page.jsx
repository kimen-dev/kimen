import { connection } from 'next/server';
import { KiAlert } from '@kimen/react/next';

import { Interaction } from './interaction';

export default async function Page() {
  await connection();
  const revision = crypto.randomUUID();
  return (
    <main>
      <KiAlert
        id="status"
        tone="danger"
        heading="Notice"
        className="fixture"
        data-revision={revision}
      >
        Check the settings.
        <span hidden data-response={revision} />
        <label>
          Topic <input name="topic" defaultValue="Original" />
        </label>
        <a slot="actions" href="#details">
          Read details
        </a>
      </KiAlert>
      <Interaction />
      <h1 id="details">Details</h1>
    </main>
  );
}
