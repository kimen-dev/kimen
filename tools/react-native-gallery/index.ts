import { registerRootComponent } from 'expo';
import { createElement } from 'react';
import { Gallery } from './src/Gallery';
import { GalleryFonts } from './src/GalleryFonts';

function GalleryRoot() {
  return createElement(GalleryFonts, { children: createElement(Gallery) });
}

registerRootComponent(GalleryRoot);
