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
import { localizer, watchLocale } from '../../utils/locale';
import { isRtl, isServer } from '../../utils/is-server';

import {
  endKeyboardPress,
  releaseKeyboardPress,
  startKeyboardPress,
} from '../../utils/keyboard-press';
import { focusThroughShadow } from '../../utils/shadow-focus';
import { offendingScheme } from '../../utils/url-scheme';
import { lightboxItemsChange, readLightboxItems } from './ki-lightbox.items';

export interface KiLightboxImage {
  /** Stable item ID when the image is referenced by a thumbnail invoker. */
  id?: string;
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
  @State() private zoomed = false;
  @State() private dialogKey = 0;

  private observer?: MutationObserver;
  private dialog: HTMLKiDialogElement | undefined;
  private stage: HTMLDivElement | undefined;
  private invoker: HTMLElement | undefined;
  private retiredDialog: HTMLKiDialogElement | undefined;
  private gesture:
    | { id: number; x: number; y: number; pan?: { left: number; top: number } }
    | undefined;

  private unwatchLocale: (() => void) | undefined;
  // Set at the start of each render, for the node helpers it calls.
  private text: ReturnType<typeof localizer> = (_key, value) => value;

  connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
    if (isServer) {
      this.readDeclarations();
      return;
    }
    this.observer = new MutationObserver(this.readDeclarations);
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['id', 'src', 'alt', 'caption'],
    });
    this.readDeclarations();
  }

  disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
    this.observer?.disconnect();
    this.clearGesture();
    this.invoker = undefined;
  }

  @Watch('index')
  @Watch('open')
  protected resetZoom(): void {
    this.zoomed = false;
    this.clearGesture();
    if (this.stage) {
      this.stage.scrollLeft = 0;
      this.stage.scrollTop = 0;
    }
  }

  /** Open a gallery image and optionally name the control that receives focus on close. */
  @Method()
  show(index = this.index, invoker?: HTMLElement): Promise<void> {
    if (!this.open || this.dialog?.open === false) {
      this.invoker = invoker;
      if (this.dialog) this.retireDialog(this.dialog);
    }
    if (!this.items) this.readDeclarations();
    this.index = this.normalizedIndex(this.images.length, index);
    this.open = true;
    return Promise.resolve();
  }

  /** Dismiss the viewer and return focus. */
  @Method()
  async hide(): Promise<void> {
    const dialog = this.dialog;
    this.open = false;
    if (dialog?.open) {
      this.retireDialog(dialog);
      await dialog.close();
    }
    this.restoreFocus();
  }

  private retireDialog(dialog: HTMLKiDialogElement): void {
    if (this.retiredDialog === dialog) return;
    // The native close notification can arrive after the next opening.
    this.retiredDialog = dialog;
    this.dialogKey += 1;
  }

  @Watch('items')
  protected itemsChanged(): void {
    this.host.dispatchEvent(new CustomEvent(lightboxItemsChange));
  }

  private readDeclarations = (): void => {
    this.declarations = readLightboxItems(this.host);
  };

  private get images(): KiLightboxImage[] {
    return this.items ?? this.declarations;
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
    event.stopPropagation();
    if (event.target !== this.dialog || event.target === this.retiredDialog || this.dialog.open) {
      return;
    }
    this.open = false;
    this.restoreFocus();
  };

  private restoreFocus(): void {
    if (this.open) return;
    const invoker = this.invoker;
    this.invoker = undefined;
    if (invoker?.isConnected) focusThroughShadow(invoker);
  }

  private get rtl(): boolean {
    return isRtl(this.host);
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
    if (this.zoomed && event.composedPath()[0] === this.stage) return;
    const current = this.normalizedIndex(this.images.length);
    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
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

  private clearGesture(): void {
    const gesture = this.gesture;
    this.gesture = undefined;
    if (gesture && this.stage?.hasPointerCapture(gesture.id)) {
      this.stage.releasePointerCapture(gesture.id);
    }
  }

  private startGesture = (event: PointerEvent): void => {
    const stage = this.stage;
    if (!stage || this.gesture || !event.isPrimary || event.button !== 0) return;
    if (this.zoomed && event.pointerType !== 'mouse') return;
    this.gesture = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      ...(this.zoomed ? { pan: { left: stage.scrollLeft, top: stage.scrollTop } } : {}),
    };
    if (event.isTrusted) stage.setPointerCapture(event.pointerId);
  };

  private moveGesture = (event: PointerEvent): void => {
    const gesture = this.gesture;
    if (gesture?.id !== event.pointerId || !gesture.pan || !this.stage) return;
    this.stage.scrollLeft = gesture.pan.left + gesture.x - event.clientX;
    this.stage.scrollTop = gesture.pan.top + gesture.y - event.clientY;
  };

  private endGesture = (event: PointerEvent): void => {
    const gesture = this.gesture;
    if (gesture?.id !== event.pointerId) return;
    this.clearGesture();
    if (gesture.pan) return;
    const delta = event.clientX - gesture.x;
    if (Math.abs(delta) >= 36 && Math.abs(delta) > Math.abs(event.clientY - gesture.y)) {
      this.select(this.normalizedIndex(this.images.length) + (delta < 0 !== this.rtl ? 1 : -1));
    }
  };

  private cancelGesture = (event: PointerEvent): void => {
    if (this.gesture?.id === event.pointerId) this.clearGesture();
  };

  private formatCounter(index: number, count: number): string {
    return this.text('counterLabel', this.counterLabel)
      .replaceAll('{index}', String(index + 1))
      .replaceAll('{count}', String(count));
  }

  render() {
    this.text = localizer(this.host, 'ki-lightbox');
    const images = this.images;
    const count = images.length;
    const index = this.normalizedIndex(count);
    const image = images[index];
    const heading = image?.alt.trim() ? image.alt : this.text('label', this.label);
    const download = image?.src.trim() && offendingScheme(image.src) === null;
    return (
      <ki-dialog
        key={this.dialogKey}
        open={this.open && Boolean(image)}
        heading={heading}
        onKi-close={this.closed}
        ref={(element) => {
          this.dialog = element;
          if (element && element !== this.retiredDialog) this.retiredDialog = undefined;
        }}
      >
        {image && this.open && (
          <div class="viewer">
            <div part="toolbar">
              <span role="status">{this.formatCounter(index, count)}</span>
              <span class="caption">{image.caption}</span>
              <ki-icon-button
                size="sm"
                variant="quaternary"
                label={
                  this.zoomed
                    ? this.text('zoomOutLabel', this.zoomOutLabel)
                    : this.text('zoomInLabel', this.zoomInLabel)
                }
                onClick={() => {
                  this.clearGesture();
                  this.zoomed = !this.zoomed;
                }}
              >
                <ki-icon name={this.zoomed ? 'zoom-out' : 'zoom-in'} />
              </ki-icon-button>
              {download && (
                <a
                  class="download"
                  href={image.src}
                  download=""
                  aria-label={this.text('downloadLabel', this.downloadLabel)}
                >
                  <ki-icon name="download" size="sm" />
                </a>
              )}
              <ki-icon-button
                size="sm"
                variant="quaternary"
                label={this.text('closeLabel', this.closeLabel)}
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
                variant="quaternary"
                label={this.text('previousLabel', this.previousLabel)}
                disabled={index === 0}
                onClick={() => {
                  this.select(index - 1);
                }}
              >
                <ki-icon class="directional" name="chevron-left" />
              </ki-icon-button>
              <div
                part="stage"
                data-zoomed={this.zoomed ? '' : undefined}
                {...(this.zoomed ? { tabIndex: 0, role: 'region', 'aria-label': heading } : {})}
                ref={(element) => {
                  this.stage = element;
                }}
                onPointerDown={this.startGesture}
                onPointerMove={this.moveGesture}
                onPointerUp={this.endGesture}
                onPointerCancel={this.cancelGesture}
                onLostPointerCapture={this.cancelGesture}
                onDragStart={(event) => {
                  event.preventDefault();
                }}
              >
                <ki-image
                  key={index}
                  src={image.src}
                  alt={heading}
                  ratio="16:9"
                  fit="contain"
                  radius="none"
                  loading="eager"
                />
              </div>
              <ki-icon-button
                variant="quaternary"
                label={this.text('nextLabel', this.nextLabel)}
                disabled={index + 1 === count}
                onClick={() => {
                  this.select(index + 1);
                }}
              >
                <ki-icon class="directional" name="chevron-right" />
              </ki-icon-button>
            </div>
            {count > 1 && (
              <div
                part="thumbnails"
                role="group"
                aria-label={this.text('thumbnailsLabel', this.thumbnailsLabel)}
              >
                {images.map((item, position) => (
                  <button
                    key={position}
                    type="button"
                    class="thumbnail"
                    tabIndex={0}
                    aria-label={item.alt.trim() || this.formatCounter(position, count)}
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
