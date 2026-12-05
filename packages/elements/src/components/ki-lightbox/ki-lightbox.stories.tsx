import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import { hills, swipeImages } from './gallery';

const meta: Meta = {
  title: 'Elements/ki-lightbox',
  component: 'ki-lightbox',
};
export default meta;
type Story = StoryObj;

const viewer = (open: boolean, items: readonly (typeof swipeImages)[number][]) => (
  <div>
    <ki-image
      src={hills}
      alt="Low green hills"
      lightbox="gallery"
      lightboxItem="hills"
      ratio="16:9"
    />
    <ki-lightbox id="gallery" open={open}>
      {items.map((item) => (
        <ki-lightbox-item key={item.id} {...item} />
      ))}
    </ki-lightbox>
  </div>
);

export const Playground: Story = { render: () => viewer(false, swipeImages.slice(0, 2)) };
export const OpenGallery: Story = { render: () => viewer(true, swipeImages) };
export const SingleImage: Story = { render: () => viewer(true, swipeImages.slice(0, 1)) };
