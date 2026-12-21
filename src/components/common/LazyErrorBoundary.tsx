import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCcw, WifiOff, X } from 'lucide-react';
import { logger } from '../../lib/logger';
import {
  clearAppCachesAndReload,
  isChunkLoadError,
  isChunkReloadInFlight,
  recoverFromChunkError,
} from '../../utils/chunkRecovery';

interface LazyErrorBoundaryProps {
  children: ReactNode;
  /** Label used for diagnostic warnings. */
  name: string;
  /**
   * When true, failures render nothing instead of a modal fallback so ambient
   * or background overlays (e.g. announcements, nudges) never disrupt gameplay.
   */
  silent?: boolean;
  /** When this key changes, the boundary resets its error state automatically. */
  resetKey?: string | number | boolean | null;
  /** Optional handler to dismiss the failed modal overlay. */
  onDismiss?: () => void;
}

interface LazyErrorBoundaryState {
  hasError: boolean;
  isChunkError: boolean;
  isReloading: boolean;
}

/**
 * Local error boundary for lazy-loaded modals and overlays.
 * Prevents a single failed chunk (stale deployment hash or mobile network blip)
 * from escalating to GlobalErrorBoundary and crashing the entire app.
 */
export class LazyErrorBoundary extends Component<
  LazyErrorBoundaryProps,
  LazyErrorBoundaryState
> {
  public state: LazyErrorBoundaryState = {
    hasError: false,
    isChunkError: false,
    isReloading: false,
  };

  public static getDerivedStateFromError(error: Error): LazyErrorBoundaryState {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
      isReloading: isChunkReloadInFlight(),
    };
  }

  public componentDidUpdate(prevProps: LazyErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, isChunkError: false, isReloading: false });
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (recoverFromChunkError(error)) {
      this.setState({ isReloading: true });
      return;
    }

    const chunkErr = isChunkLoadError(error);
    if (chunkErr || this.props.silent) {
      logger.warn(`[LazyErrorBoundary:${this.props.name}] Suppressed isolated UI failure`, {
        error: error.message,
        isChunkError: chunkErr,
        online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      });
    } else {
      logger.error(`[LazyErrorBoundary:${this.props.name}] Modal render error`, {
        error: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
      });
    }
  }

  private handleReload = () => {
    this.setState({ isReloading: true });
    void clearAppCachesAndReload();
  };

  private handleDismiss = () => {
    this.setState({ hasError: false, isChunkError: false, isReloading: false });
    this.props.onDismiss?.();
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    // Silent overlays and in-flight auto-reloads render nothing
    if (this.props.silent || this.state.isReloading) {
      return null;
    }

    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Unable to load view"
      >
        <div className="relative w-full max-w-sm rounded-2xl bg-[#161619] border border-white/10 p-6 text-center shadow-2xl">
          {this.props.onDismiss && (
            <button
              type="button"
              onClick={this.handleDismiss}
              aria-label="Close"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          )}

          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-4">
            {isOffline ? <WifiOff size={22} /> : <RefreshCcw size={22} />}
          </div>

          <h2 className="text-base font-bold text-white mb-1.5">
            {isOffline
              ? 'You appear to be offline'
              : this.state.isChunkError
                ? 'App update available'
                : 'Couldn’t open this view'}
          </h2>
          <p className="text-xs text-gray-400 leading-relaxed mb-5">
            {isOffline
              ? 'Reconnect to the internet to load this view. Your current game is safe.'
              : this.state.isChunkError
                ? 'A newer version of Variant is ready. Reload to refresh cleanly.'
                : 'Something went wrong while loading this section. Reloading usually fixes it.'}
          </p>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full bg-white text-black py-3 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCcw size={14} />
              Reload &amp; Update
            </button>
            {this.props.onDismiss && (
              <button
                type="button"
                onClick={this.handleDismiss}
                className="w-full bg-white/5 text-white/80 py-2.5 rounded-xl font-semibold text-xs border border-white/10 hover:bg-white/10 transition-colors cursor-pointer"
              >
                Back to Game
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
