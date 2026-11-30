import '../../../icons/chevron-left.js';
import '../../../icons/chevron-right.js';
import '../../../icons/download.js';
import '../../../icons/x.js';
import '../../../icons/zoom-in.js';
import '../../../icons/zoom-out.js';

import {
  Component,
  Element,
  Event,
  type EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';

import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { focusThroughShadow } from '../../utils/shadow-focus';
import { offendingScheme } from '../../utils/url-scheme';

export interface KiLightboxImage {
  src: string;
  alt: string;
  caption?: string | undefined;
}

/**
 * A modal viewer for a gallery of images.
 *
 * @whenToUse Show the full image and let people navigate, zoom, and download it.
 * @whenNotToUse Use ki-image for inline media or ki-carousel to browse content in place.
 * @slot - Direct ki-lightbox-item declarations, used when items is absent.
 * @part stage - Scrollable image viewport.
 * @part toolbar - Caption, position and actions.
 * @part thumbnails - Image navigation strip.
 */
@Component({ tag: 'ki-lightbox', styleUrl: 'ki-lightbox.css', shadow: true })
export class KiLightbox {
  @Element() private host!: HTMLElement;

  /** Gallery images. Takes precedence over declarative children. */
  @Prop({ attribute: null }) items?: KiLightboxImage[];

  /** Show the modal viewer. */
  @Prop({ mutable: true, reflect: true }) open = false;

  /** Zero-based index of the active image. @minimum 0 */
  @Prop({ mutable: true, reflect: true }) index = 0;

  /** Accessible fallback when the image has no description. */
  @Prop() label = 'Image viewer';

  /** Localized counter. Supply {index} and {count}. */
  @Prop() counterLabel = '{index} of {count}';

  /** Localized close action. */
  @Prop() closeLabel = 'Close viewer';

  /** Localized previous action. */
  @Prop() previousLabel = 'Previous image';

  /** Localized next action. */
  @Prop() nextLabel = 'Next image';

  /** Localized zoom-in action. */
  @Prop() zoomInLabel = 'Zoom in';

  /** Localized zoom-out action. */
  @Prop() zoomOutLabel = 'Zoom out';

  /** Localized download action. */
  @Prop() downloadLabel = 'Download image';

  /** Localized name of the image strip. */
  @Prop() thumbnailsLabel = 'Gallery images';

  /** Reports the active index when the person navigates. */
  @Event({ eventName: 'ki-image-change', bubbles: true, composed: true, cancelable: false })
  kiImageChange!: EventEmitter<{ index: number }>;

  @State() private declarations: KiLightboxImage[] = [];
  @State() private inferred: KiLightboxImage[] = [];
  @State() private zoomed = false;

  private observer?: MutationObserver;
  private dialog: HTMLKiDialogElement | undefined;
  private stage: HTMLDivElement | undefined;
  private invoker: HTMLElement | undefined;
  private swipe: { id: number; x: number; y: number } | undefined;

  connectedCallback(): void {
    this.observer = new MutationObserver(this.readDeclarations);
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'alt', 'caption'],
    });
    this.readDeclarations();
  }

  disconnectedCallback(): void {
    this.observer?.disconnect();
    this.swipe = undefined;
    this.invoker = undefined;
  }

  @Watch('index')
  @Watch('open')
  protected resetZoom(): void {
    this.zoomed = false;
    this.swipe = undefined;
    if (this.stage) {
      this.stage.scrollLeft = 0;
      this.stage.scrollTop = 0;
    }
  }

  /** Open a gallery image and optionally name the control that receives focus on close. */
  @Method()
  show(index = this.index, invoker?: HTMLElement): Promise<void> {
    if (!this.open) this.invoker = invoker;
    this.index = this.normalizedIndex(this.images.length, index);
    this.open = true;
    return Promise.resolve();
  }

  /** Dismiss the viewer and return focus. */
  @Method()
  hide(): Promise<void> {
    if (this.dialog?.open) return this.dialog.close();
    this.open = false;
    return Promise.resolve();
  }

  @Listen('ki-lightbox-invoke')
  protected openImage(
    event: CustomEvent<{ source: HTMLKiImageElement; invoker: HTMLElement }>,
  ): void {
    if (event.target !== this.host) return;
    const source = event.detail.source;
    if (!this.items && this.declarations.length === 0) {
      const root = this.host.getRootNode();
      if (!(root instanceof Document || root instanceof ShadowRoot)) return;
      this.inferred = Array.from(root.querySelectorAll<HTMLKiImageElement>('ki-image[lightbox]'))
        .filter(
          (image) =>
            image.getAttribute('lightbox') === this.host.id &&
            !image.decorative &&
            image.src &&
            image.alt?.trim(),
        )
        .map((image) => ({
          src: image.src,
          alt: image.alt ?? '',
          caption: (image.querySelector('[slot="caption"]')?.textContent ?? '').trim(),
        }));
    }
    const exact = this.images.findIndex(({ src, alt }) => src === source.src && alt === source.alt);
    const index = exact >= 0 ? exact : this.images.findIndex(({ src }) => src === source.src);
    if (index >= 0) void this.show(index, event.detail.invoker);
  }

  private readDeclarations = (): void => {
    this.declarations = Array.from(
      this.host.querySelectorAll(':scope > ki-lightbox-item'),
      (item) => ({
        src: item.getAttribute('src') ?? '',
        alt: item.getAttribute('alt') ?? '',
        caption: item.getAttribute('caption') ?? undefined,
      }),
    );
  };

  private get images(): KiLightboxImage[] {
    return this.items ?? (this.declarations.length ? this.declarations : this.inferred);
  }

  private normalizedIndex(length: number, index = this.index): number {
    return Math.max(0, Math.min(length - 1, Number.isFinite(index) ? Math.trunc(index) : 0));
  }

  private select(index: number): void {
    const images = this.images;
    const next = this.normalizedIndex(images.length, index);
    if (next === this.normalizedIndex(images.length)) return;
    this.index = next;
    this.kiImageChange.emit({ index: next });
  }

  private closed = (event: CustomEvent): void => {
    if (event.target !== this.dialog) return;
    event.stopPropagation();
    // Escape and backdrop report a cancelable request before the native close.
    // Wait until ki-dialog has applied it and restored native focus.
    requestAnimationFrame(() => {
      if (this.dialog?.open) return;
      this.open = false;
      const invoker = this.invoker;
      this.invoker = undefined;
      if (invoker?.isConnected) focusThroughShadow(invoker);
    });
  };

  private get rtl(): boolean {
    return getComputedStyle(this.host).direction === 'rtl';
  }

  @Listen('keydown')
  protected keys(event: KeyboardEvent): void {
    if (
      !this.open ||
      event.defaultPrevented ||
      !this.dialog ||
      !event.composedPath().includes(this.dialog)
    )
      return;
    const current = this.normalizedIndex(this.images.length);
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        if (this.zoomed && event.composedPath()[0] === this.stage) return;
        this.select(current + ((event.key === 'ArrowRight') !== this.rtl ? 1 : -1));
        break;
      case 'Home':
        this.select(0);
        break;
      case 'End':
        this.select(this.images.length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  private startSwipe = (event: PointerEvent): void => {
    if (this.zoomed || !event.isPrimary || event.button !== 0) return;
    this.swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    if (event.isTrusted) this.stage?.setPointerCapture(event.pointerId);
  };

  private endSwipe = (event: PointerEvent): void => {
    const start = this.swipe;
    if (start?.id !== event.pointerId) return;
    this.swipe = undefined;
    const delta = event.clientX - start.x;
    if (Math.abs(delta) >= 36 && Math.abs(delta) > Math.abs(event.clientY - start.y)) {
      this.select(this.normalizedIndex(this.images.length) + (delta < 0 !== this.rtl ? 1 : -1));
    }
  };

  render() {
    const images = this.images;
    const index = this.normalizedIndex(images.length);
    const image = images[index];
    const heading = image?.alt.trim() ? image.alt : this.label;
    const counter = this.counterLabel
      .replaceAll('{index}', String(index + 1))
      .replaceAll('{count}', String(images.length));
    const rtl = this.rtl;
    const download = image?.src.trim() && offendingScheme(image.src) === null;
    return (
      <ki-dialog
        open={this.open && Boolean(image)}
        heading={heading}
        onKi-close={this.closed}
        ref={(element) => {
          this.dialog = element;
        }}
      >
        {image && this.open && (
          <div class="viewer">
            <div part="toolbar">
              <span role="status">{counter}</span>
              <span class="caption">{image.caption}</span>
              <ki-icon-button
                size="sm"
                label={this.zoomed ? this.zoomOutLabel : this.zoomInLabel}
                onClick={() => {
                  this.zoomed = !this.zoomed;
                }}
              >
                <ki-icon name={this.zoomed ? 'zoom-out' : 'zoom-in'} />
              </ki-icon-button>
              {download && (
                <a class="download" href={image.src} download="" aria-label={this.downloadLabel}>
                  <ki-icon name="download" size="sm" />
                </a>
              )}
              <ki-icon-button
                size="sm"
                label={this.closeLabel}
                autofocus
                onClick={() => {
                  void this.hide();
                }}
              >
                <ki-icon name="x" />
              </ki-icon-button>
            </div>
            <div class="main">
              <ki-icon-button
                label={this.previousLabel}
                disabled={index === 0}
                onClick={() => {
                  this.select(index - 1);
                }}
              >
                <ki-icon name={rtl ? 'chevron-right' : 'chevron-left'} />
              </ki-icon-button>
              <div
                part="stage"
                data-zoomed={this.zoomed ? '' : undefined}
                {...(this.zoomed ? { tabIndex: 0, role: 'region', 'aria-label': heading } : {})}
                ref={(element) => {
                  this.stage = element;
                }}
                onPointerDown={this.startSwipe}
                onPointerUp={this.endSwipe}
                onPointerCancel={() => {
                  this.swipe = undefined;
                }}
              >
                <ki-image
                  src={image.src}
                  alt={heading}
                  ratio="16:9"
                  fit="contain"
                  radius="none"
                  loading="eager"
                />
              </div>
              <ki-icon-button
                label={this.nextLabel}
                disabled={index + 1 === images.length}
                onClick={() => {
                  this.select(index + 1);
                }}
              >
                <ki-icon name={rtl ? 'chevron-left' : 'chevron-right'} />
              </ki-icon-button>
            </div>
            {images.length > 1 && (
              <div part="thumbnails" role="group" aria-label={this.thumbnailsLabel}>
                {images.map((item, position) => (
                  <button
                    key={position}
                    type="button"
                    class="thumbnail"
                    tabIndex={0}
                    aria-label={
                      item.alt.trim() ||
                      this.counterLabel
                        .replaceAll('{index}', String(position + 1))
                        .replaceAll('{count}', String(images.length))
                    }
                    aria-current={position === index ? 'true' : undefined}
                    onKeyDown={startKeyboardPress}
                    onKeyUp={releaseKeyboardPress}
                    onBlur={endKeyboardPress}
                    onClick={() => {
                      this.select(position);
                    }}
                  >
                    <ki-image src={item.src} decorative ratio="4:3" radius="none" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </ki-dialog>
    );
  }
}
