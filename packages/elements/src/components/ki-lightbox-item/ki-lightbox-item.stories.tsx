import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import { hills, coast } from './gallery';

const meta: Meta = {
  title: 'Elements/ki-lightbox-item',
  component: 'ki-lightbox-item',
};
export default meta;
type Story = StoryObj;

const viewer = (open: boolean, single: boolean) => (
  <div>
    <ki-image
      src={hills}
      alt="Low green hills"
      lightbox="gallery"
      lightboxItem="hills"
      ratio="16:9"
    />
    <ki-lightbox id="gallery" open={open}>
      <ki-lightbox-item
        id="hills"
        src={hills}
        alt="Low green hills"
        caption="View from the ridge"
      />
      {!single && <ki-lightbox-item src={coast} alt="Wide coastal view" />}
    </ki-lightbox>
  </div>
);

export const Playground: Story = { render: () => viewer(false, false) };
export const OpenGallery: Story = { render: () => viewer(true, false) };
export const SingleImage: Story = { render: () => viewer(true, true) };
