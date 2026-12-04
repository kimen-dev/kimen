import { KiAlert } from '@kimen/react/next';

import { Interaction } from './interaction';

export default function Page() {
  return (
    <main>
      <KiAlert id="status" tone="danger" heading="Notice" className="fixture">
        Check the settings.
        <a slot="actions" href="#details">Read details</a>
      </KiAlert>
      <Interaction />
      <h1 id="details">Details</h1>
    </main>
  );
}
