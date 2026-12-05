import { cookies } from 'next/headers';
import Link from 'next/link';
import { connection } from 'next/server';
import {
  KiAlert,
  KiCalendar,
  KiCitation,
  KiInput,
  KiMenu,
  KiPopover,
  KiSources,
} from '@kimen/react/next';

import { GlobalAttributes } from './global-attributes';
import { Interaction } from './interaction';

export default async function Page() {
  await connection();
  const revision = crypto.randomUUID();
  const style = { paddingTop: 12, opacity: 0.8 };
  return (
    <main>
      <KiAlert
        id="status"
        tone="danger"
        heading="Notice"
        className="fixture"
        data-revision={revision}
        style={style}
      >
        Check the settings. <span draggable={true}>Drag label</span>
        <span hidden data-response={revision} />
        <form id="native-form">
          <label>
            Topic <input name="topic" defaultValue="Original" spellCheck={false} />
          </label>
          <label>
            Notes <textarea name="notes" defaultValue="Initial notes" />
          </label>
          <label>
            Blank notes <textarea name="blank" defaultValue={'\t '} />
          </label>
          <label>
            Region
            <select name="region" defaultValue="eu">
              <option value="us">North America</option>
              <option value="eu">Europe</option>
            </select>
          </label>
          <label>
            <input name="updates" type="checkbox" defaultChecked value="yes" /> Updates
          </label>
        </form>
        <a slot="actions" href="#details" style={style}>
          Read details
        </a>
      </KiAlert>
      <section dir="rtl">
        <KiCalendar id="rtl-calendar" date="2026-12-05" />
      </section>
      <KiAlert hidden id="slot-url-check">
        <a id="safe-slot-url" href="/details">
          Details
        </a>
        <a id="blocked-slot-url" href={' \tJaVa\nscript:void 0'}>
          Unavailable
        </a>
        <iframe id="blocked-slot-frame" title="Preview" src="data:text/html,Preview" />
      </KiAlert>
      <Interaction />
      <GlobalAttributes revised={(await cookies()).has('updated-attributes')} />
      <Link href="/attributes">Open attribute fixture</Link>
      <h1 id="details">Details</h1>
      <KiCitation
        id="evidence-citation"
        citationRef="evidence"
        ssrContext={{ source: { id: 'evidence', title: 'Evidence', href: '#details' } }}
      />
      <KiSources open>
        <ki-source source-id="evidence" title="Evidence" href="#details" />
      </KiSources>
      <form id="preferences">
        <fieldset disabled>
          <legend>
            <KiInput
              label="Legend topic"
              customError="Correct the legend topic"
              ssrContext={{ form: { id: 'preferences' }, fieldset: 'first-legend' }}
            />
            <KiAlert ssrContext={{ form: { id: 'preferences' }, fieldset: 'first-legend' }}>
              <input aria-label="Region code" name="region" defaultValue="eu" form="preferences" />
            </KiAlert>
          </legend>
          <KiInput
            label="Disabled topic"
            customError="Hidden topic error"
            ssrContext={{ form: { id: 'preferences' }, fieldset: 'disabled' }}
          />
        </fieldset>
      </form>
      <button id="options" type="button">
        Options
      </button>
      <KiMenu anchor="options" open ssrContext={{ anchorId: 'options' }}>
        <ki-menu-item value="edit">Edit entry</ki-menu-item>
      </KiMenu>
      <button id="more" type="button">
        More
      </button>
      <KiPopover for="more" open ssrContext={{ anchorId: 'more' }}>
        <a href="#details">Read entry</a>
      </KiPopover>
    </main>
  );
}
