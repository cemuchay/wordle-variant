/* eslint-disable @typescript-eslint/no-explicit-any */
import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import { isChunkLoadError, recoverFromChunkError } from './chunkRecovery';

export type PreloadableComponent<T extends ComponentType<any>> = LazyExoticComponent<T> & {
  preload: () => Promise<any>;
};

export interface SafeLazyOptions {
  /** Number of automatic retries before triggering cache-clearing reload or throwing. */
  retries?: number;
  /** Base delay in ms before the first retry (doubles on each retry). */
  retryDelayMs?: number;
}

const DEFAULT_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 350;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function importWithRetry<T extends ComponentType<any>>(
  importFunc: () => Promise<{ default: T } | { [key: string]: any }>,
  retries: number,
  retryDelayMs: number,
): Promise<{ default: T }> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const module = await importFunc();
      if (module && 'default' in module) {
        return module as { default: T };
      }
      return module as any;
    } catch (error) {
      lastError = error;

      // Only retry transient/chunk load errors when the browser is online
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      if (attempt < retries && !isOffline && isChunkLoadError(error)) {
        await sleep(retryDelayMs * Math.pow(2, attempt));
        continue;
      }

      break;
    }
  }

  throw lastError;
}

/**
 * A wrapper around React.lazy that:
 * 1. Retries transient mobile/network dynamic import failures with short backoff.
 * 2. Purges stale Service Worker / Cache Storage HTML shells and reloads cleanly
 *    when a deployment mismatch removes old hashed chunks (with concurrent-failure
 *    and reload-loop protection).
 * 3. Exposes a .preload() method for idle background warming.
 */
export const safeLazy = <T extends ComponentType<any>>(
  importFunc: () => Promise<{ default: T } | { [key: string]: any }>,
  options?: SafeLazyOptions,
): PreloadableComponent<T> => {
  const retries = options?.retries ?? DEFAULT_RETRIES;
  const retryDelayMs = options?.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;

  const LazyComponent = lazy(async () => {
    try {
      return await importWithRetry(importFunc, retries, retryDelayMs);
    } catch (error) {
      if (recoverFromChunkError(error)) {
        // Keep Suspense pending while the browser purges caches and reloads
        return new Promise<{ default: T }>(() => {});
      }

      throw error;
    }
  });

  (LazyComponent as any).preload = () => {
    return importFunc().catch((error) => {
      console.warn('Failed to preload dynamic component:', error);
    });
  };

  return LazyComponent as PreloadableComponent<T>;
};
