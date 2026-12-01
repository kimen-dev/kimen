interface Client {
  readonly host: HTMLElement;
  run(stamp: number, eligible: boolean): boolean;
  sleep(): void;
}

const viewportThreshold = 1e-7;
const schedulers = new WeakMap<Document, SceneLoop>();

/** One frame callback and viewport observer shared by the connected players. */
export function sceneLoop(document: Document): SceneLoop {
  const existing = schedulers.get(document);
  if (existing) return existing;
  const loop = new SceneLoop(document);
  schedulers.set(document, loop);
  return loop;
}

class SceneLoop {
  readonly #document: Document;
  readonly #window: Window;
  readonly #clients = new Map<Element, Client>();
  readonly #intersecting = new Set<Element>();
  readonly #observer: IntersectionObserver;
  #pending: number | undefined;

  constructor(document: Document) {
    this.#document = document;
    const view = document.defaultView;
    if (!view) throw new Error('Scene playback requires a rendered document');
    this.#window = view;
    this.#observer = new view.IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting, intersectionRatio } of entries) {
          const client = this.#clients.get(target);
          if (!client) continue;
          if (isIntersecting && intersectionRatio > 0) this.#intersecting.add(target);
          else {
            this.#intersecting.delete(target);
            client.sleep();
          }
        }
        this.request();
      },
      { threshold: viewportThreshold },
    );
  }

  #visibility = (): void => {
    for (const client of this.#clients.values()) client.sleep();
    this.request();
  };

  connect(client: Client): void {
    if (!this.#clients.size) this.#document.addEventListener('visibilitychange', this.#visibility);
    this.#clients.set(client.host, client);
    this.#observer.observe(client.host);
    this.request();
  }

  disconnect(client: Client): void {
    this.#observer.unobserve(client.host);
    this.#intersecting.delete(client.host);
    this.#clients.delete(client.host);
    client.sleep();
    if (this.#clients.size) return;
    this.#document.removeEventListener('visibilitychange', this.#visibility);
    if (this.#pending !== undefined) this.#window.cancelAnimationFrame(this.#pending);
    this.#pending = undefined;
  }

  request(): void {
    if (this.#pending !== undefined || !this.#clients.size) return;
    this.#pending = this.#window.requestAnimationFrame((stamp) => {
      this.#pending = undefined;
      let active = false;
      for (const client of this.#clients.values()) {
        const eligible = !this.#document.hidden && this.#intersecting.has(client.host);
        active = client.run(stamp, eligible) || active;
      }
      if (active) this.request();
    });
  }
}
