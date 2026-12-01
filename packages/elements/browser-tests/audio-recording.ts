import { type Mock, vi } from 'vitest';

interface SimulatedRecording {
  play: Mock<() => Promise<void>>;
  pause: Mock<() => void>;
  setMetadataLoaded: (loaded: boolean) => void;
  finish: () => void;
}

/** Supply a media timeline while the component's controls and events run in the browser. */
export function simulateRecording(media: HTMLAudioElement, duration: number): SimulatedRecording {
  let metadataLoaded = false;
  let paused = true;
  let ended = false;
  let currentTime = 0;
  const signal = (type: string) => media.dispatchEvent(new Event(type));
  const play = vi.fn(() => {
    paused = false;
    ended = false;
    signal('play');
    return Promise.resolve();
  });
  const pause = vi.fn(() => {
    paused = true;
    signal('pause');
  });
  media.preload = 'none';
  Object.defineProperties(media, {
    readyState: { get: () => (metadataLoaded ? media.HAVE_METADATA : media.HAVE_NOTHING) },
    duration: { get: () => (metadataLoaded ? duration : Number.NaN) },
    paused: { get: () => paused },
    ended: { get: () => ended },
    currentTime: {
      get: () => currentTime,
      set: (seconds: number) => {
        currentTime = seconds;
        signal('timeupdate');
      },
    },
    play: { value: play },
    pause: { value: pause },
  });

  return {
    play,
    pause,
    setMetadataLoaded: (loaded: boolean) => {
      metadataLoaded = loaded;
      if (loaded) signal('loadedmetadata');
    },
    finish: () => {
      paused = true;
      ended = true;
      media.currentTime = duration;
      signal('ended');
    },
  };
}
