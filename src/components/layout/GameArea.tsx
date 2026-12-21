import { Suspense, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import type { GuessResult, LetterStatus } from '../../types/game';
import { useApp } from '../../context/AppContext';
import { useIsResponsive } from '../../hooks/useResponsive';
import { useStuckDetector } from '../../hooks/useStuckDetector';
import { useAppStore } from '../../store/useAppStore';
import { loadWordLists } from '../../data/words';
import { safeLazy } from '../../utils/safeLazy';
import { safeLocalStorage } from '../../utils/storage';
import { PopularStartersNudge } from '../game/PopularStartersNudge';
import { MobileGameLayout } from './game/MobileGameLayout';
import { DesktopGameLayout } from './game/DesktopGameLayout';
import type { DailyMarathonSummary } from './game/DesktopSidePanel';
import type { LiveEngagementContext, RankedRecommendation } from '../../lib/engagement/types';
import returnAnimationTime from '../../utils/returnAnimationTime';

const LocalWordLookupModal = safeLazy(() =>
    import('../tools/WordLookupModal').then((m) => ({ default: m.WordLookupModal })),
);

interface GameAreaProps {
    wordLength: number;
    maxAttempts: number;
    guesses: GuessResult[][];
    currentGuess: string;
    cursorIndex?: number;
    editIndex?: number | null;
    letterStatuses: Record<string, LetterStatus>;
    hintRecord: { letter: string; index: number; row?: number } | null;
    isGameOver: boolean;
    isRevealing?: boolean;
    isShake?: boolean;
    isSaving?: boolean;
    onChar: (char: string) => void;
    onDelete: () => void;
    onClearRow?: () => void;
    onSetGuess?: (word: string) => void;
    onEnter: () => void;
    onSetCursor?: (index: number) => void;
    onSetEditIndex?: (index: number | null) => void;
    isAlreadyPlayed?: boolean;
    gameplayType?: 'regular' | 'challenge' | 'archive' | 'guest';
    onHint?: () => void;
    usedHint?: boolean;
    canShowHint?: boolean;
    isHintLocked?: boolean;
    date?: string | null;
    onClose?: () => void;
    gameMessage?: string;
    targetWord?: string;
    onNavigate?: (item: "play" | "chat" | "leaderboard" | "challenges" | "wordup") => void;
    onOpenFreePlay?: (mode: 'guest' | 'archive') => void;
    activeDailyMarathons?: DailyMarathonSummary[];
    isMarathonLoading?: boolean;
    isMarathonError?: boolean;
    setSelectedChallengeId?: (id: string | null) => void;
    setIsChallengeOpen?: (open: boolean) => void;
    liveEngagementContext?: LiveEngagementContext | null;
    onLaunchRecommendation?: (rec: RankedRecommendation) => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onLaunchMarathonGame?: (challenge: any, participation: any, gameIndex: number) => void;
}

export const GameArea = ({
    wordLength,
    maxAttempts,
    guesses,
    currentGuess,
    cursorIndex,
    editIndex,
    letterStatuses,
    hintRecord,
    isGameOver,
    isRevealing = false,
    isShake,
    onChar,
    onDelete,
    onClearRow,
    onSetGuess,
    onEnter,
    onSetCursor,
    onSetEditIndex,
    isAlreadyPlayed = false,
    gameplayType = 'regular',
    onHint,
    usedHint,
    canShowHint,
    isHintLocked,
    gameMessage,
    targetWord = '',
    date: explicitDate,
    onClose,
    onNavigate,
    onOpenFreePlay,
    activeDailyMarathons = [],
    isMarathonLoading = false,
    isMarathonError = false,
    setSelectedChallengeId,
    setIsChallengeOpen,
    liveEngagementContext,
    onLaunchRecommendation,
    onLaunchMarathonGame,
}: GameAreaProps) => {
    const { preferences, date: contextDate } = useApp();
    const effectiveDate = explicitDate || contextDate || new Date().toISOString().split('T')[0];
    const { isDesktop, isWideDesktop } = useIsResponsive();
    const [gridDimensions, setGridDimensions] = useState({ maxWidth: 360, maxHeight: 460 });
    const containerRef = useRef<HTMLDivElement>(null);
    const keyboardRef = useRef<HTMLDivElement>(null);
    const wasGameOverOnMount = useRef(isGameOver || isAlreadyPlayed);

    const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(() => {
        try {
            return safeLocalStorage.getItem('variant_desktop_inspector_collapsed') !== 'true';
        } catch {
            return true;
        }
    });
    const [inspectorTab, setInspectorTab] = useState<'tools' | 'live'>('tools');
    const [isInspectorLookupExpanded, setIsInspectorLookupExpanded] = useState(false);

    const handleSetInspectorOpen = useCallback((open: boolean) => {
        setIsInspectorOpen(open);
        try {
            safeLocalStorage.setItem('variant_desktop_inspector_collapsed', String(!open));
        } catch {
            // Ignore storage errors
        }
    }, []);

    // Instantaneous game over state resolution (0ms when already finished and not mid-reveal animation)
    const [hideKeyboardState, setHideKeyboard] = useState(
        () => isGameOver || isAlreadyPlayed || (isGameOver && !isRevealing),
    );
    const hideKeyboard =
        isAlreadyPlayed || (isGameOver && !isRevealing) || hideKeyboardState;
    const [isBoardCollapsed, setIsBoardCollapsed] = useState(true);

    const updateDimensions = useCallback(() => {
        if (!containerRef.current) return;
        const container = containerRef.current;
        const containerRect = container.getBoundingClientRect();
        const computedStyle = window.getComputedStyle(container);
        const containerPadding = (parseFloat(computedStyle.paddingTop) || 0) + (parseFloat(computedStyle.paddingBottom) || 0);

        let siblingHeights = 0;
        let flowChildrenCount = 0;

        for (let i = 0; i < container.children.length; i++) {
            const child = container.children[i] as HTMLElement;
            if (child.classList.contains('grid-wrapper-parent')) continue;

            const childStyle = window.getComputedStyle(child);
            if (childStyle.position !== 'absolute' && childStyle.position !== 'fixed' && childStyle.display !== 'none') {
                flowChildrenCount++;
                siblingHeights += child.getBoundingClientRect().height;
                siblingHeights += (parseFloat(childStyle.marginTop) || 0) + (parseFloat(childStyle.marginBottom) || 0);
            }
        }

        let containerGap = 0;
        if (flowChildrenCount > 1 && (computedStyle.display === 'flex' || computedStyle.display === 'grid')) {
            const gapVal = parseFloat(computedStyle.gap) || 0;
            containerGap = gapVal * (flowChildrenCount - 1);
        }

        let headerOverlap = 0;
        const headerEl = document.getElementById('challenge-modal-header') || document.querySelector('.app-header');
        if (headerEl) {
            const headerRect = headerEl.getBoundingClientRect();
            if (containerRect.top < headerRect.bottom) {
                headerOverlap = headerRect.bottom - containerRect.top;
            }
        }

        let availableHeight = containerRect.height - containerPadding - siblingHeights - containerGap - headerOverlap - 8;
        const availableWidth = containerRect.width - (parseFloat(computedStyle.paddingLeft) || 0) - (parseFloat(computedStyle.paddingRight) || 0) - 16;

        const minHeightFallback = Math.min(containerRect.height || 260, window.innerHeight * 0.30);
        availableHeight = Math.max(minHeightFallback, availableHeight);

        setGridDimensions({
            maxWidth: Math.max(180, availableWidth),
            maxHeight: Math.max(180, availableHeight)
        });
    }, []);

    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver(() => {
            updateDimensions();
        });
        observer.observe(containerRef.current);
        if (keyboardRef.current) {
            observer.observe(keyboardRef.current);
        }

        const handleResize = () => {
            updateDimensions();
        };
        window.addEventListener('resize', handleResize);
        window.addEventListener('orientationchange', handleResize);

        const initialTimer = setTimeout(updateDimensions, 50);

        return () => {
            observer.disconnect();
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('orientationchange', handleResize);
            clearTimeout(initialTimer);
        };
    }, [updateDimensions, isDesktop, hideKeyboard]);

    const [delayedKeyboardStatuses, setDelayedKeyboardStatuses] = useState(letterStatuses);
    const keyboardStatuses = guesses.length === 0 ? letterStatuses : delayedKeyboardStatuses;
    const [showHelp, setShowHelp] = useState(false);
    const [localLookupOpen, setLocalLookupOpen] = useState(false);
    const starterScopeKey = `${effectiveDate}:${wordLength}`;
    const [dismissedStarterScope, setDismissedStarterScope] = useState<string | null>(null);
    const isStartersDismissed = dismissedStarterScope === starterScopeKey;
    const setGlobalWordLookupOpen = useAppStore((s) => s.setWordLookupOpen);

    const canShowWordLookup = gameplayType !== 'challenge';
    const { shouldGlowLookup, dismissGlow } = useStuckDetector({
        guessesCount: guesses.length,
        currentGuess,
        isGameOver,
        isShake,
        enabled: canShowWordLookup,
    });

    const handleOpenWordLookup = useCallback(() => {
        dismissGlow();
        if (gameplayType === 'regular') {
            if (isWideDesktop && isInspectorOpen && !isGameOver) {
                setInspectorTab('tools');
                setIsInspectorLookupExpanded((prev) => !prev);
            } else {
                setGlobalWordLookupOpen(true);
            }
        } else {
            setLocalLookupOpen(true);
        }
    }, [dismissGlow, gameplayType, isWideDesktop, isInspectorOpen, isGameOver, setGlobalWordLookupOpen]);

    const handlePrefetchWordLookup = useCallback(() => {
        void import('../tools/WordLookupModal');
        void loadWordLists(wordLength, false);
    }, [wordLength]);

    const handleSelectLookupWordLocal = useCallback(
        (word: string) => {
            if (onSetGuess) {
                onSetGuess(word);
            } else {
                onClearRow?.();
                word.toUpperCase().split('').forEach((ch) => onChar(ch));
            }
        },
        [onSetGuess, onClearRow, onChar],
    );

    const handleDismissStarters = useCallback(() => {
        setDismissedStarterScope(starterScopeKey);
    }, [starterScopeKey]);

    const handleToggleStarters = useCallback(() => {
        setDismissedStarterScope((prev) => {
            const nextDismissed = prev !== starterScopeKey;
            if (!nextDismissed && isWideDesktop && isInspectorOpen) {
                setInspectorTab('tools');
            }
            return nextDismissed ? starterScopeKey : null;
        });
    }, [starterScopeKey, isWideDesktop, isInspectorOpen]);

    const canUseStarterNudge =
        gameplayType === 'regular' &&
        !isGameOver &&
        !isAlreadyPlayed &&
        guesses.length === 0 &&
        Boolean(onSetGuess);

    const showStarterNudge =
        canUseStarterNudge &&
        currentGuess.replace(/\0/g, '').length === 0 &&
        !isStartersDismissed;

    const emptyGridOverlay = useMemo(
        () =>
            onSetGuess && gameplayType === 'regular' ? (
                <PopularStartersNudge
                    wordLength={wordLength}
                    date={effectiveDate}
                    visible={showStarterNudge}
                    onSelectStarter={onSetGuess}
                    onDismiss={handleDismissStarters}
                />
            ) : null,
        [onSetGuess, gameplayType, wordLength, effectiveDate, showStarterNudge, handleDismissStarters],
    );

    useEffect(() => {
        if (guesses.length === 0) return;
        const delay = returnAnimationTime(wordLength);
        const timer = setTimeout(() => {
            setDelayedKeyboardStatuses(letterStatuses);
        }, delay);
        return () => clearTimeout(timer);
    }, [guesses.length, letterStatuses, wordLength]);

    useEffect(() => {
        if (isGameOver || isAlreadyPlayed) {
            if (wasGameOverOnMount.current || isAlreadyPlayed) {
                const timer = setTimeout(() => setHideKeyboard(true), 0);
                return () => clearTimeout(timer);
            } else {
                const hideDelay = returnAnimationTime(wordLength);
                const timer = setTimeout(() => {
                    setHideKeyboard(true);
                }, hideDelay);
                return () => clearTimeout(timer);
            }
        } else {
            wasGameOverOnMount.current = false;
            const timer = setTimeout(() => setHideKeyboard(false), 0);
            return () => clearTimeout(timer);
        }
    }, [isGameOver, isAlreadyPlayed, wordLength]);

    const sharedProps = {
        wordLength,
        maxAttempts,
        guesses,
        currentGuess,
        cursorIndex,
        editIndex,
        letterStatuses,
        keyboardStatuses,
        hintRecord,
        isGameOver,
        isAlreadyPlayed,
        isShake,
        compact: preferences.compactMode,
        gameplayType,
        targetWord,
        gameMessage,
        usedHint,
        canShowHint,
        isHintLocked,
        hideKeyboard,
        isBoardCollapsed,
        gridDimensions,
        showHelp,
        date: effectiveDate,
        onClose,
        onChar,
        onDelete,
        onClearRow,
        onSetGuess,
        onEnter,
        onSetCursor,
        onSetEditIndex,
        onHint,
        onToggleRules: () => setShowHelp((prev) => !prev),
        onToggleBoardCollapse: () => setIsBoardCollapsed((prev) => !prev),
        onOpenWordLookup: handleOpenWordLookup,
        onPrefetchWordLookup: handlePrefetchWordLookup,
        canShowWordLookup,
        shouldGlowLookup,
        canShowStartersToggle: canUseStarterNudge,
        isStartersVisible: showStarterNudge,
        isStartersDismissed,
        onToggleStarters: handleToggleStarters,
        onDismissStarters: handleDismissStarters,
        emptyGridOverlay,
        isInspectorOpen,
        isInspectorLookupExpanded,
        inspectorTab,
        onSetInspectorOpen: handleSetInspectorOpen,
        onSetInspectorLookupExpanded: setIsInspectorLookupExpanded,
        onSetInspectorTab: setInspectorTab,
        onNavigate,
        onOpenFreePlay,
        activeDailyMarathons,
        isMarathonLoading,
        isMarathonError,
        setSelectedChallengeId,
        setIsChallengeOpen,
        liveEngagementContext,
        onLaunchRecommendation,
        onLaunchMarathonGame,
        containerRef,
        keyboardRef,
    };

    return (
        <div className="gameplay-container flex-1 flex flex-col min-h-0 min-w-0 w-full max-w-full overflow-x-hidden relative">
            {isDesktop ? (
                <DesktopGameLayout {...sharedProps} />
            ) : (
                <MobileGameLayout {...sharedProps} />
            )}

            {gameplayType !== 'regular' && localLookupOpen && (
                <Suspense fallback={null}>
                    <LocalWordLookupModal
                        isOpen={localLookupOpen}
                        onClose={() => setLocalLookupOpen(false)}
                        wordLength={wordLength}
                        guesses={guesses}
                        hintRecord={hintRecord}
                        onSelectWord={handleSelectLookupWordLocal}
                    />
                </Suspense>
            )}
        </div>
    );
};
