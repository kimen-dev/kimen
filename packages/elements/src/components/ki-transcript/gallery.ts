import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-video id="gallery-video" label="Play design sync" hidden><video></video></ki-video>
<ki-transcript for="gallery-video" heading="Design sync" searchable
  segments='[{"start":0,"end":4,"speaker":"Ana","text":"Let’s look at the dark palette before Friday."},{"start":4,"end":11,"speaker":"Leo","text":"Gold is still weak on white. We print the values next to it."},{"start":11,"end":15,"speaker":"Ana","text":"Fine. Scatter stays at three series."}]'>
</ki-transcript>
<ki-transcript heading="Empty transcript"></ki-transcript>`,
  prepare: (wrapper: HTMLElement) => {
    const media = wrapper.querySelector('video');
    if (media) {
      media.currentTime = 4;
      media.dispatchEvent(new Event('timeupdate'));
    }
    return Promise.resolve();
  },
} satisfies VisualGallery;
