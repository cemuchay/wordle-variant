import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCcw, Home, WifiOff } from "lucide-react";
import { logger } from "../lib/logger";
import {
  clearAppCachesAndReload,
  isChunkLoadError,
  isChunkReloadInFlight,
  recoverFromChunkError,
} from "../utils/chunkRecovery";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  isChunkError: boolean;
  isReloading: boolean;
}

class GlobalErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    isChunkError: false,
    isReloading: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      isChunkError: isChunkLoadError(error),
      isReloading: isChunkReloadInFlight(),
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Attempt automatic cache-clearing reload for stale deployment chunk errors
    if (recoverFromChunkError(error)) {
      this.setState({ isReloading: true });
      return;
    }

    // Chunk errors that remain (offline or already retried within cooldown) should
    // not fire false-alarm CRITICAL UI CRASH fatal alerts.
    if (isChunkLoadError(error)) {
      logger.warn("DYNAMIC CHUNK LOAD FAILURE", {
        error: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        online: typeof navigator !== "undefined" ? navigator.onLine : true,
      });
      return;
    }

    // Log genuine fatal UI crash
    logger.fatal("CRITICAL UI CRASH", {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    });
  }

  private handleReset = () => {
    this.setState({ isReloading: true });
    void clearAppCachesAndReload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.state.isReloading) {
        return (
          <div className="fixed inset-0 flex items-center justify-center bg-gray-950 p-6 z-9999">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-8 h-8 rounded-full border-2 border-white/15 border-t-white animate-spin" />
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Updating Variant…
              </p>
            </div>
          </div>
        );
      }

      const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
      const isChunk = this.state.isChunkError;

      return (
        <div className="fixed inset-0 flex items-center justify-center bg-gray-950 p-6 z-9999">
          <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-2xl text-center shadow-2xl">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center border mx-auto mb-6 ${
                isChunk
                  ? "bg-amber-500/10 border-amber-500/20"
                  : "bg-red-500/10 border-red-500/20"
              }`}
            >
              {isChunk && isOffline ? (
                <WifiOff className="text-amber-400" size={32} />
              ) : isChunk ? (
                <RefreshCcw className="text-amber-400" size={32} />
              ) : (
                <AlertTriangle className="text-red-500" size={32} />
              )}
            </div>

            <h1 className="text-xl font-black uppercase tracking-tighter text-white mb-2">
              {isChunk
                ? isOffline
                  ? "Connection Interrupted"
                  : "Update Available"
                : "System Failure"}
            </h1>
            <p className="text-xs text-gray-400 font-bold uppercase mb-8 leading-relaxed">
              {isChunk
                ? isOffline
                  ? "We couldn't load part of the app while offline. Reconnect and tap reload — your game progress is safe."
                  : "A new version of Variant was just deployed. Tap below to refresh cleanly — your data is safe."
                : "The application encountered an unexpected error. Don't worry, your data is likely safe — the UI just hit a snag."}
            </p>

            <div className="space-y-3">
              <button
                onClick={this.handleReset}
                className="w-full bg-white text-black py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-correct transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCcw size={16} />
                {isChunk ? "Refresh & Update" : "Hard Reset"}
              </button>

              <button
                onClick={() => (window.location.href = "/")}
                className="w-full bg-white/5 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest border border-white/10 hover:bg-white/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home size={16} />
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default GlobalErrorBoundary;
