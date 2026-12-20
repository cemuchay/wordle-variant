/* eslint-disable @typescript-eslint/no-explicit-any */
import { AlertTriangle, ChevronDown, Eye, Keyboard as KeyboardIcon, RefreshCw, X } from 'lucide-react';
import { Suspense, memo, useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { ANIMATION } from '../../constants/game';
import { useApp } from '../../context/AppContext';
import { useChallengeContext } from '../../context/ChallengeContext';
import { useChallengeGameEngine } from '../../hooks/useChallengeGameEngine';
import { useIsResponsive } from '../../hooks/useResponsive';
import { useKeyboard } from '../../hooks/useKeyboard';
import { useStuckDetector } from '../../hooks/useStuckDetector';
import { loadWordLists } from '../../data/words';
import { safeLazy } from '../../utils/safeLazy';
import { safeLocalStorage } from '../../utils/storage';
import { getHandicapStarter, parseMarathonGames } from '../../utils/marathon';
import returnAnimationTime from '../../utils/returnAnimationTime';
import { NewGrid } from '../NewGrid';
import { Keyboard } from '../Keyboard';
import { PopularStartersNudge } from '../game/PopularStartersNudge';
import { NetworkLog } from './ChallengeUIElements';
import type { LetterStatus } from '../../types/game';

const WordLookupModal = safeLazy(() =>
    import('../tools/WordLookupModal').then((m) => ({ default: m.WordLookupModal })),
);

const CHALLENGE_KEYBOARD_COLLAPSED_KEY = 'variant_desktop_keyboard_collapsed';
const ALPHABET_ROW_1 = 'ABCDEFGHIJKLM'.split('');
const ALPHABET_ROW_2 = 'NOPQRSTUVWXYZ'.split('');

const ChallengeCompactLetterStrip = memo(
    ({
        letterStatuses,
        onChar,
        onExpandKeyboard,
    }: {
        letterStatuses: Record<string, LetterStatus>;
        onChar: (char: string) => void;
        onExpandKeyboard: () => void;
    }) => {
        const getChipStyle = (status?: LetterStatus) => {
            switch (status) {
                case 'correct':
                    return 'bg-correct border-correct text-white';
                case 'present':
                    return 'bg-present border-present text-white';
                case 'absent':
                    return 'bg-absent/75 border-white/[0.06] text-white/35';
                default:
                    return 'bg-white/[0.07] border-white/[0.1] text-white/85 hover:bg-white/[0.14]';
            }
        };

        return (
            <div className="w-full max-w-[460px] mx-auto px-3 py-2 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center gap-2.5">
                <div className="flex-1 flex flex-col gap-1">
                    {[ALPHABET_ROW_1, ALPHABET_ROW_2].map((row, rowIdx) => (
                        <div key={rowIdx} className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1">
                            {row.map((letter) => (
                                <button
                                    key={letter}
                                    type="button"
                                    onClick={(e) => {
                                        onChar(letter);
                                        e.currentTarget.blur();
                                    }}
                                    className={`h-6 rounded-md border text-[10px] font-bold flex items-center justify-center transition-colors cursor-pointer ${getChipStyle(letterStatuses[letter])}`}
                                >
                                    {letter}
                                </button>
                            ))}
                        </div>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={onExpandKeyboard}
                    title="Show on-screen keyboard"
                    aria-label="Show on-screen keyboard"
                    className="h-12 px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-white/70 hover:text-white flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer shrink-0"
                >
                    <KeyboardIcon size={14} />
                    <span className="text-[9px] font-semibold tracking-tight">Keys</span>
                </button>
            </div>
        );
    },
);
ChallengeCompactLetterStrip.displayName = 'ChallengeCompactLetterStrip';

interface RegularGameplayProps {
    challenge: any;
    participation: any;
    triggerToast: (msg: string, duration?: number) => void;
    submitChallengeResult: (result: any, wordLength?: number, gameIndex?: number) => Promise<boolean>;
    onFinish: () => void;
    gameIndex?: number | null; // Optional override for Marathon mode
    onBack?: () => void; // Optional back handler
}

export const RegularGameplay = memo(function RegularGameplay({
    challenge, participation, triggerToast, submitChallengeResult, onFinish, gameIndex, onBack
}: RegularGameplayProps) {
    const { setBackAction } = useChallengeContext();
    const { isDynamicIslandVisible, isChallengeOpen, isChatOpen, date: appDate } = useApp();
    const { isDesktop, isDesktopShell } = useIsResponsive();

    const { state, actions, isSaving, syncFailed, retryCount, wordLength, maxAttempts, networkLogs } = useChallengeGameEngine({
        challenge,
        participation,
        triggerToast,
        submitChallengeResult,
        onFinish,
        gameIndex,
        onLengthComplete: onBack || onFinish
    });

    const { guesses, currentGuess, cursorIndex, editIndex, letterStatuses, isGameOver, isShake, usedHint, hintRecord } = state;

    // Stabilize UI state to wait for reveal animations
    const [stableGuessesCount, setStableGuessesCount] = useState(guesses.length);
    const [stableIsHintDisabled, setStableIsHintDisabled] = useState(state.isHintDisabled);

    useEffect(() => {
        if (!state.isRevealing) {
            setStableGuessesCount(guesses.length);
            setStableIsHintDisabled(state.isHintDisabled);
        }
    }, [guesses.length, state.isRevealing, state.isHintDisabled]);

    const wasGameOverOnMount = useRef(isGameOver);
    const [hideKeyboard, setHideKeyboard] = useState(wasGameOverOnMount.current);
    const [showSentenceModal, setShowSentenceModal] = useState(false);
    const [isWordLookupOpen, setIsWordLookupOpen] = useState(false);
    const starterScopeKey = `${challenge.id}:${gameIndex ?? 'single'}:${wordLength}`;
    const [dismissedStarterScope, setDismissedStarterScope] = useState<string | null>(null);
    const isStartersDismissed = dismissedStarterScope === starterScopeKey;
    const [isKeyboardCollapsed, setIsKeyboardCollapsed] = useState<boolean>(() => {
        try {
            return safeLocalStorage.getItem(CHALLENGE_KEYBOARD_COLLAPSED_KEY) === 'true';
        } catch {
            return false;
        }
    });

    const handleToggleKeyboardCollapse = useCallback(() => {
        setIsKeyboardCollapsed((prev) => {
            const next = !prev;
            try {
                safeLocalStorage.setItem(CHALLENGE_KEYBOARD_COLLAPSED_KEY, String(next));
            } catch {
                // Ignore storage errors
            }
            return next;
        });
    }, []);

    const handleDismissStarters = useCallback(() => {
        setDismissedStarterScope(starterScopeKey);
    }, [starterScopeKey]);

    const handleToggleStarters = useCallback(() => {
        setDismissedStarterScope((prev) => (prev === starterScopeKey ? null : starterScopeKey));
    }, [starterScopeKey]);

    const canShowWordLookup = !challenge.disable_word_lookup;
    const { shouldGlowLookup, dismissGlow } = useStuckDetector({
        guessesCount: guesses.length,
        currentGuess,
        isGameOver,
        isShake,
        enabled: canShowWordLookup,
    });

    const handleOpenWordLookup = useCallback(() => {
        dismissGlow();
        setIsWordLookupOpen(true);
    }, [dismissGlow]);

    const handlePrefetchWordLookup = useCallback(() => {
        void import('../tools/WordLookupModal');
        void loadWordLists(wordLength, true);
    }, [wordLength]);
    // const [debugInfo, setDebugInfo] = useState({
    //     siblingHeights: 0,
    //     containerGap: 0,
    //     headerOverlap: 0,
    //     containerPadding: 0
    // });
    const [gridDimensions, setGridDimensions] = useState({ maxWidth: 320, maxHeight: 400 });
    const containerRef = useRef<HTMLDivElement>(null);
    const keyboardRef = useRef<HTMLDivElement>(null);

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
            const childStyle = window.getComputedStyle(child);
            if (childStyle.position === 'absolute' || childStyle.position === 'fixed') {
                continue;
            }
            flowChildrenCount++;

            const isGridParent = child.classList.contains('grid-wrapper-parent') || child.querySelector('.grid-wrapper-parent');
            if (!isGridParent) {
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
        const headerEl = document.getElementById('challenge-modal-header');
        if (headerEl) {
            const headerRect = headerEl.getBoundingClientRect();
            if (containerRect.top < headerRect.bottom) {
                headerOverlap = headerRect.bottom - containerRect.top;
            }
        }

        let availableHeight = containerRect.height - containerPadding - siblingHeights - containerGap - headerOverlap - 8;
        const availableWidth = containerRect.width - (parseFloat(computedStyle.paddingLeft) || 0) - (parseFloat(computedStyle.paddingRight) || 0) - 16;

        // Safeguard to prevent collapsing grids on iOS/iPhone WebKit sizing bugs
        const minHeightFallback = Math.min(containerRect.height || 240, window.innerHeight * 0.30);
        availableHeight = Math.max(minHeightFallback, availableHeight);

        setGridDimensions({
            maxWidth: Math.max(160, availableWidth),
            maxHeight: Math.max(160, availableHeight)
        });

        // setDebugInfo({
        //     siblingHeights,
        //     containerGap,
        //     headerOverlap,
        //     containerPadding
        // });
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

        const handleViewportResize = () => {
            updateDimensions();
        };
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', handleViewportResize);
            window.visualViewport.addEventListener('scroll', handleViewportResize);
        }

        // Initial triggers
        updateDimensions();

        // Timeout fallbacks to handle WebKit layout delays on mount
        const t1 = setTimeout(updateDimensions, 80);
        const t2 = setTimeout(updateDimensions, 350);

        return () => {
            observer.disconnect();
            clearTimeout(t1);
            clearTimeout(t2);
            if (window.visualViewport) {
                window.visualViewport.removeEventListener('resize', handleViewportResize);
                window.visualViewport.removeEventListener('scroll', handleViewportResize);
            }
        };
    }, [updateDimensions]);

    const [keyboardStatuses, setKeyboardStatuses] = useState(letterStatuses);

    useEffect(() => {
        if (guesses.length === 0) {
            setKeyboardStatuses(letterStatuses);
            return;
        }
        const delay = returnAnimationTime(wordLength);
        const timer = setTimeout(() => {
            setKeyboardStatuses(letterStatuses);
        }, delay);
        return () => clearTimeout(timer);
    }, [guesses.length, letterStatuses, wordLength]);

    useEffect(() => {
        if (isGameOver) {
            if (wasGameOverOnMount.current) {
                setHideKeyboard(true);
            } else {
                const hideDelay = returnAnimationTime(wordLength);
                const timer = setTimeout(() => {
                    setHideKeyboard(true);
                }, hideDelay);
                return () => clearTimeout(timer);
            }
        } else {
            setHideKeyboard(false);
            wasGameOverOnMount.current = false;
        }
    }, [isGameOver, wordLength]);

    // Physical Keyboard Support (disabled when challenge view is hidden or chat/lookup is open)
    useKeyboard(actions, isGameOver || !isChallengeOpen || isChatOpen || isWordLookupOpen);

    useEffect(() => {
        // Ensure window has focus to capture keyboard events when game starts
        window.focus();

        const back = onBack || onFinish;
        setBackAction(() => back);
        return () => {
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            //@ts-expect-error
            setBackAction((prev: any) => prev === back ? null : prev);
        };
    }, [onBack, onFinish, setBackAction]);

    const starterWord = getHandicapStarter(challenge, gameIndex ?? 0, wordLength);
    const showStarter = starterWord && !challenge.handicap_enforced && guesses.length === 0 && !isGameOver;
    const canUsePopularStarters =
        !starterWord &&
        !challenge.is_sentence &&
        !challenge.disable_word_lookup &&
        guesses.length === 0 &&
        !isGameOver &&
        wordLength >= 4 &&
        wordLength <= 7;
    const showPopularStarters =
        canUsePopularStarters &&
        currentGuess.replace(/\0/g, '').length === 0 &&
        !isStartersDismissed;
    const isFinalGuess = stableGuessesCount === maxAttempts - 1;
    const isHintLockedInChallenge =
        !usedHint &&
        (stableGuessesCount < ANIMATION.HINT_MIN_GUESSES ||
            (!isFinalGuess && stableIsHintDisabled));

    const sentenceGames = useMemo(() => {
        if (!challenge.is_sentence) return null;
        return parseMarathonGames(challenge.target_word, challenge.salt);
    }, [challenge.target_word, challenge.salt, challenge.is_sentence]);

    const lastGuess = guesses[guesses.length - 1];

    if (lastGuess) {
        const charCounts: Record<string, number> = {};
        for (const res of lastGuess) {
            if (res.letter) {
                const char = res.letter.toUpperCase();
                charCounts[char] = (charCounts[char] || 0) + 1;
                if (charCounts[char] >= 3) {

                    break;
                }
            }
        }
    }


    return (
        <div className="gameplay-container flex-1 flex flex-col p-2 sm:p-3 gap-2 sm:gap-3 relative overflow-hidden min-h-0">
            <NetworkLog logs={networkLogs} />

            {/* Sync Status Overlay */}
            <div className={`absolute left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 ${isDynamicIslandVisible ? 'top-12' : 'top-2'}`}>
                {isSaving && (retryCount > 0 || syncFailed) && (
                    <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 flex items-center gap-2 animate-in fade-in zoom-in duration-300">
                        <RefreshCw size={10} className="animate-spin text-red-500" />
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/70">
                            {syncFailed ? 'Retrying sync...' : `Retrying ${retryCount}/3...`}
                        </span>
                    </div>
                )}

                {syncFailed && !isSaving && (
                    <button
                        onClick={actions.retrySync}
                        className="bg-red-500/90 backdrop-blur-md px-4 py-1.5 rounded-full border border-red-400/50 flex items-center gap-2 animate-bounce shadow-lg shadow-red-500/20 active:scale-95 transition-all"
                    >
                        <AlertTriangle size={12} className="text-white" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-white">
                            Sync Failed - Retry?
                        </span>
                    </button>
                )}
            </div>

            <div ref={containerRef} className="flex-1 flex flex-col items-center min-h-0 w-full overflow-y-auto scrollbar-hide gap-3 px-2">
                {/* Recommended Starter Pill (when applicable) */}
                {showStarter && (
                    <div className="w-full max-w-md shrink-0 flex items-center justify-center px-2">
                        <button
                            type="button"
                            onClick={() => actions.onSetGuess(starterWord.toUpperCase())}
                            className="bg-amber-500/12 border border-amber-400/30 hover:bg-amber-500/20 text-amber-300 text-[11px] font-semibold px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 animate-in fade-in duration-200 cursor-pointer active:scale-95"
                        >
                            <span>Starter:</span>
                            <span className="font-mono font-bold tracking-wider text-white">{starterWord.toUpperCase()}</span>
                        </button>
                    </div>
                )}
                {sentenceGames && (() => {
                    const renderSentenceContent = () => (
                        sentenceGames.map((g, idx) => {
                            const prog = participation?.marathon_progress?.find((p: any) => p.game_index === idx);
                            const isCompleted = prog?.status === 'completed' || (idx < (gameIndex ?? 0));
                            const isActive = idx === gameIndex;

                            if (isCompleted) {
                                return (
                                    <span key={idx} className="text-xs font-black text-correct uppercase border-b-2 border-correct/30 px-1 py-0.5 animate-in fade-in duration-200">
                                        {g.word}
                                    </span>
                                );
                            } else if (isActive) {
                                return (
                                    <span key={idx} className="text-[10px] font-black text-indigo-300 tracking-wider px-1.5 py-0.5 bg-indigo-500/15 border border-indigo-500/40 rounded-md">
                                        {Array(g.wordLength).fill('_').join(' ')}
                                    </span>
                                );
                            } else {
                                return (
                                    <span key={idx} className="text-[9px] font-black text-white/30 uppercase border-b border-dashed border-white/10 px-1 py-0.5">
                                        {g.wordLength}L
                                    </span>
                                );
                            }
                        })
                    );

                    if (sentenceGames.length > 6) {
                        return (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setShowSentenceModal(true)}
                                    className="bg-indigo-950/40 hover:bg-indigo-900/50 border border-indigo-500/30 text-indigo-300 text-xs font-bold px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 shrink-0 shadow-sm cursor-pointer active:scale-95"
                                >
                                    <Eye className="w-3.5 h-3.5 text-indigo-400" />
                                    Show Sentence ({sentenceGames.length} words)
                                </button>

                                {showSentenceModal && (
                                    <div
                                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
                                        onClick={() => setShowSentenceModal(false)}
                                    >
                                        <div
                                            className="bg-[#121420] border border-indigo-500/30 p-4 rounded-2xl max-w-sm w-full shadow-2xl relative flex flex-col items-center gap-3 animate-in zoom-in-95 duration-200"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div className="w-full flex items-center justify-between border-b border-white/10 pb-2">
                                                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                                                    <Eye className="w-3.5 h-3.5 text-indigo-400" />
                                                    Sentence Progress
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowSentenceModal(false)}
                                                    className="text-white/50 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                                                    aria-label="Close"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>

                                            <div className="bg-indigo-950/40 border border-indigo-500/20 p-3 rounded-xl w-full flex flex-wrap gap-x-2.5 gap-y-2 items-center justify-center text-center max-h-60 overflow-y-auto">
                                                {renderSentenceContent()}
                                            </div>

                                            <p className="text-[10px] text-white/40 text-center">
                                                Click outside or press ✕ to return to your game
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </>
                        );
                    }

                    return (
                        <div className="bg-indigo-950/30 border border-indigo-500/25 p-3 rounded-xl max-w-md w-full shrink-0 flex flex-wrap gap-x-2.5 gap-y-1.5 items-center justify-center text-center">
                            {renderSentenceContent()}
                        </div>
                    );
                })()}

                <div className={`relative grid-wrapper-parent shrink-0 my-auto ${maxAttempts > 6 ? 'py-2 px-4 sm:py-4 sm:px-6' : 'py-1'}`}>
                    <NewGrid
                        wordLength={wordLength}
                        maxAttempts={maxAttempts}
                        guesses={guesses}
                        currentGuess={currentGuess}
                        cursorIndex={cursorIndex}
                        editIndex={editIndex}
                        hintRecord={hintRecord}
                        isChallengeMode={true}
                        isShake={isShake}
                        compact={!isDesktop}
                        gameplayType="challenge"
                        onSetCursor={actions.onSetCursor}
                        onSetEditIndex={actions.onSetEditIndex}
                        onClearRow={actions.onClearRow}
                        onHint={actions.handleHint}
                        usedHint={usedHint}
                        canShowHint={!challenge.disable_hints}
                        isHintLocked={isHintLockedInChallenge}
                        onOpenWordLookup={handleOpenWordLookup}
                        onPrefetchWordLookup={handlePrefetchWordLookup}
                        canShowWordLookup={canShowWordLookup}
                        shouldGlowLookup={shouldGlowLookup}
                        canShowStartersToggle={canUsePopularStarters}
                        isStartersVisible={showPopularStarters}
                        onToggleStarters={handleToggleStarters}
                        emptyGridOverlay={
                            canUsePopularStarters ? (
                                <PopularStartersNudge
                                    wordLength={wordLength}
                                    date={appDate}
                                    visible={showPopularStarters}
                                    onSelectStarter={actions.onSetGuess}
                                    onDismiss={handleDismissStarters}
                                />
                            ) : null
                        }
                        maxGridWidth={gridDimensions.maxWidth}
                        maxGridHeight={gridDimensions.maxHeight}
                    />
                </div>
            </div>

            {canShowWordLookup && isWordLookupOpen && (
                <Suspense fallback={null}>
                    <WordLookupModal
                        isOpen={isWordLookupOpen}
                        onClose={() => setIsWordLookupOpen(false)}
                        wordLength={wordLength}
                        guesses={guesses}
                        hintRecord={hintRecord}
                        onSelectWord={actions.onSetGuess}
                        isChallenge={true}
                    />
                </Suspense>
            )}

            {!hideKeyboard && (
                <div ref={keyboardRef} className="w-full max-w-[540px] mx-auto pb-[calc(0.5rem+env(safe-area-inset-bottom,0))] shrink-0 px-2 flex flex-col items-center gap-1">
                    {isDesktopShell && isKeyboardCollapsed ? (
                        <ChallengeCompactLetterStrip
                            letterStatuses={keyboardStatuses}
                            onChar={actions.onChar}
                            onExpandKeyboard={handleToggleKeyboardCollapse}
                        />
                    ) : (
                        <>
                            <Keyboard
                                onChar={actions.onChar}
                                onDelete={actions.onDelete}
                                onEnter={actions.onEnter}
                                letterStatuses={keyboardStatuses}
                                gameplayType="challenge"
                                wordLength={wordLength}
                            />
                            {isDesktopShell && (
                                <button
                                    type="button"
                                    onClick={handleToggleKeyboardCollapse}
                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium text-white/30 hover:text-white/65 hover:bg-white/[0.05] transition-colors cursor-pointer"
                                    aria-label="Collapse on-screen keyboard to compact letter bar"
                                >
                                    <span>Compact keys</span>
                                    <ChevronDown size={11} />
                                </button>
                            )}
                        </>
                    )}
                </div>
            )}

            {/* Visual Sizing Diagnostics */}
            {/* <div className="absolute inset-0 pointer-events-none z-50 border border-dashed border-red-500/20">
                <div
                    className="absolute left-0 right-0 border-t border-b border-dashed border-green-500/40 bg-green-500/5 flex items-center justify-center text-[10px] font-mono text-green-400"
                    style={{
                        top: `${debugInfo.containerPadding / 2}px`,
                        height: `${gridDimensions.maxHeight}px`
                    }}
                >
                    Available Height: {gridDimensions.maxHeight}px
                </div>
                <div className="absolute bottom-2 left-2 bg-black/90 p-2 rounded-md border border-white/10 text-[9px] font-mono text-yellow-400 space-y-0.5 pointer-events-auto">
                    <div>CONTAINER H: {containerRef.current?.getBoundingClientRect().height.toFixed(1)}px</div>
                    <div>SIBLINGS: {debugInfo.siblingHeights.toFixed(1)}px</div>
                    <div>GAPS: {debugInfo.containerGap.toFixed(1)}px</div>
                    <div>OVERLAP: {debugInfo.headerOverlap.toFixed(1)}px</div>
                    <div>PADDING: {debugInfo.containerPadding.toFixed(1)}px</div>
                </div>
            </div> */}
        </div>
    );
});
