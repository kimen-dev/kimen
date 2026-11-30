import type { VisualGallery } from '../../../browser-tests/visual/galleries';

// Eight cards: two columns in the 640px capture keep the clickable modes
// inside its 700px height. The contract audit's 414px viewport gets one
// column, so no card sits outside the viewport axe measures.
export default {
  html: [
    '<style>.card-gallery{display:grid;align-items:start;gap:16px}@media (min-width:600px){.card-gallery{grid-template-columns:1fr 1fr}}</style>',
    '<div class="card-gallery">',
    '<ki-card>',
    '<div slot="media" style="block-size:96px;background:linear-gradient(135deg,#334155,#94a3b8);"></div>',
    '<h3 slot="header" style="margin:0;">Monthly report</h3>',
    '<p style="margin:0;">Revenue increased across every region this quarter.</p>',
    '<button slot="footer" type="button">Download</button>',
    '</ki-card>',
    '<ki-card>Storage is almost full.</ki-card>',
    '<ki-card><h3 slot="header" style="margin:0;">Header only</h3><p style="margin:0;">Body copy.</p><button slot="footer" type="button">Close</button></ki-card>',
    '<ki-card variant="elevated"><h3 slot="header" style="margin:0;">Elevated</h3><p style="margin:0;">Raised surface with a resting shadow.</p></ki-card>',
    '<ki-card variant="filled"><h3 slot="header" style="margin:0;">Filled</h3><p style="margin:0;">Tinted surface for grouped content.</p></ki-card>',
    '<ki-card variant="outlined" href="#incident-42"><h3 slot="header">Search index rebuild</h3><p style="margin:0;">Clickable outlined card.</p><button type="button" slot="footer">Bookmark</button></ki-card>',
    '<ki-card variant="filled" interactive><h3 slot="header">Preview report</h3><p style="margin:0;">Clickable card with a primary action.</p></ki-card>',
    '<ki-card variant="outlined"><a slot="header" href="/projects">Projects</a><p style="margin:0;">Browse active and archived work.</p></ki-card>',
    '</div>',
  ].join(''),
} satisfies VisualGallery;
