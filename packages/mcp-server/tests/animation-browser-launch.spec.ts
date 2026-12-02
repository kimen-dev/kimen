import { afterEach, expect, it, vi } from 'vitest';

import { launchLocalBrowser } from '../src/animation/browser.js';

const { launch } = vi.hoisted(() => ({ launch: vi.fn() }));
vi.mock('playwright-core', () => ({ chromium: { launch } }));

const platform = Object.getOwnPropertyDescriptor(process, 'platform');

afterEach(() => {
  if (platform) Object.defineProperty(process, 'platform', platform);
  vi.unstubAllEnvs();
  launch.mockReset();
});

it('explains how to allow the Chromium sandbox when Linux blocks browser startup', async () => {
  vi.stubEnv('KIMEN_CHROMIUM_PATH', process.execPath);
  Object.defineProperty(process, 'platform', { value: 'linux' });
  launch.mockRejectedValue(new Error('Target page, context or browser has been closed'));

  await expect(launchLocalBrowser()).rejects.toThrow(
    /AppArmor.*unprivileged user namespace.*profile for this Chromium executable/u,
  );
  expect(launch).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      executablePath: process.execPath,
      headless: true,
      chromiumSandbox: true,
    }),
  );
});
