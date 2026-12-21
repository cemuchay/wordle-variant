import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { Suspense } from 'react';
import {
  isChunkLoadError,
  recoverFromChunkError,
  purgeAppCaches,
  __resetChunkRecoveryStateForTests,
} from '../utils/chunkRecovery';
import { safeLazy } from '../utils/safeLazy';
import { LazyErrorBoundary } from '../components/common/LazyErrorBoundary';
import GlobalErrorBoundary from '../components/GlobalErrorBoundary';
import { logger } from '../lib/logger';

const CHUNK_ERR = new TypeError(
  'Failed to fetch dynamically imported module: https://www.wordle-variant.xyz/assets/AnnouncementModal-EoHeztOV.js',
);

describe('chunkRecovery & resilient dynamic imports', () => {
  const originalOnLine = Object.getOwnPropertyDescriptor(window.navigator, 'onLine');
  const originalReload = window.location.reload;
  let reloadMock: ReturnType<typeof vi.fn>;
  let cachesDeleteMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    __resetChunkRecoveryStateForTests();
    vi.restoreAllMocks();

    reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload: reloadMock, href: 'https://www.wordle-variant.xyz/' },
    });

    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });

    cachesDeleteMock = vi.fn().mockResolvedValue(true);
    Object.defineProperty(globalThis, 'caches', {
      configurable: true,
      value: {
        keys: vi.fn().mockResolvedValue(['variant-cache-v2', 'variant-cache-v3']),
        delete: cachesDeleteMock,
      },
    });
  });

  afterEach(() => {
    __resetChunkRecoveryStateForTests();
    if (originalOnLine) {
      Object.defineProperty(window.navigator, 'onLine', originalOnLine);
    }
    if (originalReload) {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...window.location, reload: originalReload },
      });
    }
  });

  it('detects dynamic import / chunk load errors across browsers and ignores normal errors', () => {
    expect(isChunkLoadError(CHUNK_ERR)).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBe(true);
    expect(isChunkLoadError(Object.assign(new Error('Loading chunk 12 failed'), { name: 'ChunkLoadError' }))).toBe(true);
    expect(isChunkLoadError(new Error('Unable to preload CSS for /assets/app.css'))).toBe(true);

    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined (reading 'id')"))).toBe(false);
    expect(isChunkLoadError(null)).toBe(false);
  });

  it('safeLazy retries transient chunk failures and renders without reloading when a retry succeeds', async () => {
    let attempts = 0;
    const LazyWidget = safeLazy(
      async () => {
        attempts += 1;
        if (attempts < 2) throw CHUNK_ERR;
        return { default: () => <div>Recovered Widget</div> };
      },
      { retries: 2, retryDelayMs: 5 },
    );

    render(
      <Suspense fallback={<div>Loading...</div>}>
        <LazyWidget />
      </Suspense>,
    );

    expect(await screen.findByText('Recovered Widget')).toBeInTheDocument();
    expect(attempts).toBe(2);
    expect(reloadMock).not.toHaveBeenCalled();
  });

  it('purges caches and reloads once on persistent chunk failure, suppressing concurrent chunk errors', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const first = recoverFromChunkError(CHUNK_ERR);
    // Concurrent failure in the same render pass should ALSO be suppressed (return true) without double-reloading
    const concurrent = recoverFromChunkError(
      new TypeError('Failed to fetch dynamically imported module: https://www.wordle-variant.xyz/assets/Other-abc.js'),
    );

    expect(first).toBe(true);
    expect(concurrent).toBe(true);

    await waitFor(() => {
      expect(cachesDeleteMock).toHaveBeenCalledWith('variant-cache-v2');
      expect(cachesDeleteMock).toHaveBeenCalledWith('variant-cache-v3');
      expect(reloadMock).toHaveBeenCalledTimes(1);
    });

    warnSpy.mockRestore();
  });

  it('does not trigger reload when offline', () => {
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      get: () => false,
    });

    expect(recoverFromChunkError(CHUNK_ERR)).toBe(false);
    expect(reloadMock).not.toHaveBeenCalled();
  });

  it('purgeAppCaches clears all Cache Storage entries safely', async () => {
    await purgeAppCaches();
    expect(cachesDeleteMock).toHaveBeenCalledTimes(2);
  });

  it('LazyErrorBoundary with silent isolates failed ambient modals without crashing the app or logging fatal', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fatalSpy = vi.spyOn(logger, 'fatal').mockImplementation(() => {});
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});

    // Simulate offline so recovery does not reload and error reaches boundary
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      get: () => false,
    });

    function BrokenModal(): null {
      throw CHUNK_ERR;
    }

    render(
      <GlobalErrorBoundary>
        <div>Daily Wordle Board</div>
        <LazyErrorBoundary name="AnnouncementModal" silent>
          <BrokenModal />
        </LazyErrorBoundary>
      </GlobalErrorBoundary>,
    );

    expect(screen.getByText('Daily Wordle Board')).toBeInTheDocument();
    expect(screen.queryByText(/system failure/i)).not.toBeInTheDocument();
    expect(fatalSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(
      '[LazyErrorBoundary:AnnouncementModal] Suppressed isolated UI failure',
      expect.objectContaining({ isChunkError: true }),
    );

    errorSpy.mockRestore();
  });

  it('LazyErrorBoundary without silent renders a dismissible recovery dialog', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const onDismiss = vi.fn();

    // Simulate already inside cooldown so it renders the fallback dialog
    window.sessionStorage.setItem('last-chunk-reload', String(Date.now()));

    function BrokenUserModal(): null {
      throw CHUNK_ERR;
    }

    render(
      <div>
        <div>Main Game</div>
        <LazyErrorBoundary name="UserModals" onDismiss={onDismiss}>
          <BrokenUserModal />
        </LazyErrorBoundary>
      </div>,
    );

    expect(screen.getByText('Main Game')).toBeInTheDocument();
    expect(screen.getByText('App update available')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /back to game/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it('GlobalErrorBoundary treats chunk errors as non-fatal Update Available instead of CRITICAL UI CRASH', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fatalSpy = vi.spyOn(logger, 'fatal').mockImplementation(() => {});
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});

    // Already reloaded recently so GlobalErrorBoundary renders fallback instead of reloading
    window.sessionStorage.setItem('last-chunk-reload', String(Date.now()));

    function BrokenPage(): null {
      throw CHUNK_ERR;
    }

    render(
      <GlobalErrorBoundary>
        <BrokenPage />
      </GlobalErrorBoundary>,
    );

    expect(screen.getByText('Update Available')).toBeInTheDocument();
    expect(screen.queryByText('System Failure')).not.toBeInTheDocument();
    expect(fatalSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(
      'DYNAMIC CHUNK LOAD FAILURE',
      expect.objectContaining({ error: CHUNK_ERR.message }),
    );

    errorSpy.mockRestore();
  });

  it('GlobalErrorBoundary still logs CRITICAL UI CRASH for genuine runtime exceptions', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fatalSpy = vi.spyOn(logger, 'fatal').mockImplementation(() => {});

    function BrokenRuntime(): null {
      throw new Error('Unexpected null pointer in game state');
    }

    render(
      <GlobalErrorBoundary>
        <BrokenRuntime />
      </GlobalErrorBoundary>,
    );

    expect(screen.getByText('System Failure')).toBeInTheDocument();
    expect(fatalSpy).toHaveBeenCalledWith(
      'CRITICAL UI CRASH',
      expect.objectContaining({ error: 'Unexpected null pointer in game state' }),
    );

    errorSpy.mockRestore();
  });
});
