/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useMemo, useRef } from "react";
import { loadWordLists } from "../../data/words";
import {
   checkGuess,
   getLetterStatuses,
   calculateSkillIndex,
   getShapeShifterFeedbackAndWord,
   isHintDisabled,
   getHint,
} from "../../lib/game-logic";
import { ANIMATION_DURATION, TOAST_DURATION } from "../../constants/ui";
import { RETRY } from "../../constants/game";
import { logger } from "../../lib/logger";
import returnAnimationTime from "../../utils/returnAnimationTime";

interface UseActionsProps {
   state: any;
   dispatch: React.Dispatch<any>;
   isGameOver: boolean;
   isSaving: boolean;
   wordLength: number;
   targetWord: string;
   guesses: any[];
   triggerToast: (msg: string, duration?: number) => void;
   ask: (params: any) => Promise<boolean>;
   challenge: any;
   targetWords: string[];
   setTargetWords: (words: string[]) => void;
   setActiveTargetWord: (word: string) => void;
   initialTargetWord: string;
   maxAttempts: number;
   setIsSaving: (val: boolean) => void;
   setRetryCount: (val: number) => void;
   effectiveMaxTime: number | null;
   isMarathon: boolean;
   gameIndex: number | null | undefined;
   wrappedSubmitResult: (
      payload: any,
      wordLen?: number,
      gIdx?: number,
   ) => Promise<boolean>;
   saveToLocal: (payload: any, needsSync?: boolean) => void;
   onLengthComplete?: () => void;
   onFinish: () => void;
   setSyncFailed: (val: boolean) => void;
   lastPayloadRef: React.MutableRefObject<any>;
   usedHint: boolean;
   hintRecord: any;
   retrySync: () => Promise<void>;
}

export const useActions = ({
   state,
   dispatch,
   isGameOver,
   isSaving,
   wordLength,
   targetWord,
   guesses,
   triggerToast,
   ask,
   challenge,
   targetWords,
   setTargetWords,
   setActiveTargetWord,
   initialTargetWord,
   maxAttempts,
   setIsSaving,
   setRetryCount,
   effectiveMaxTime,
   isMarathon,
   gameIndex,
   wrappedSubmitResult,
   saveToLocal,
   onLengthComplete,
   onFinish,
   setSyncFailed,
   lastPayloadRef,
   usedHint,
   hintRecord,
   retrySync,
}: UseActionsProps) => {
   const isSubmittingRef = useRef(false);

   const onChar = useCallback(
      (char: string) => {
         if (isGameOver) return;
         dispatch({ type: "TYPE_CHAR", char, wordLength });
      },
      [isGameOver, dispatch, wordLength],
   );

   const onDelete = useCallback(() => {
      if (isGameOver) return;
      dispatch({ type: "DELETE_CHAR" });
   }, [isGameOver, dispatch]);

   const onClearRow = useCallback(() => {
      if (isGameOver) return;
      dispatch({ type: "RESET_CURRENT_GUESS" });
   }, [isGameOver, dispatch]);

   const onSetGuess = useCallback(
      (word: string) => {
         if (isGameOver) return;
         dispatch({ type: "SET_CURRENT_GUESS", word, wordLength });
      },
      [isGameOver, dispatch, wordLength],
   );

   const onSetCursor = useCallback(
      (index: number) => {
         dispatch({ type: "SET_CURSOR", index });
      },
      [dispatch],
   );

   const onSetEditIndex = useCallback(
      (index: number | null) => {
         dispatch({ type: "SET_EDIT_INDEX", index });
      },
      [dispatch],
   );

   const onCursorLeft = useCallback(() => {
      const newIdx = Math.max(0, state.cursorIndex - 1);
      dispatch({ type: "SET_CURSOR", index: newIdx });
   }, [state.cursorIndex, dispatch]);

   const onCursorRight = useCallback(() => {
      const newIdx = Math.min(state.currentGuess.length, state.cursorIndex + 1);
      dispatch({ type: "SET_CURSOR", index: newIdx });
   }, [state.cursorIndex, state.currentGuess.length, dispatch]);

   const onEnter = useCallback(async () => {
      if (isSaving) {
         triggerToast("Syncing latest game state, please wait...", TOAST_DURATION.SHORT);
         return;
      }
      if (isGameOver || state.currentGuess.length !== wordLength)
         return;
      if (isSubmittingRef.current) return;
      isSubmittingRef.current = true;

      try {
         const upperGuess = state.currentGuess.toUpperCase();

         const { valid } = await loadWordLists(wordLength, true);
         if (!valid.has(upperGuess)) {
            triggerToast("Not in word list.");
            dispatch({ type: "SHAKE_GUESS" });
            setTimeout(
               () => dispatch({ type: "STOP_SHAKE" }),
               ANIMATION_DURATION.SHAKE,
            );
            return;
         }

         const alreadyGuessed = guesses.some((guess: any) => {
            const word = guess
               .map((charObj: any) => charObj.letter)
               .join("")
               .toUpperCase();
            return word === upperGuess;
         });

         if (alreadyGuessed) {
            const confirmSubmit = await ask({
               title: "Duplicate Guess",
               message: `You already guessed "${upperGuess}". Are you sure you want to submit it again?`,
               confirmLabel: "Yes, submit",
               cancelLabel: "No, cancel",
               type: "info",
            });
            if (!confirmSubmit) return;
         }

         let result = checkGuess(upperGuess, targetWord);
         let finalTargetWord = targetWord;
         const updatedTargetWords = [...targetWords];

         if (challenge.is_shapeshifter) {
            const shiftResult = await getShapeShifterFeedbackAndWord(
               upperGuess,
               targetWord,
               guesses,
               wordLength,
               hintRecord,
            );
            result = shiftResult.feedback;
            finalTargetWord = shiftResult.nextWord;

            updatedTargetWords.push(finalTargetWord);

            setTargetWords(updatedTargetWords);
            setActiveTargetWord(finalTargetWord);
         }

         const submitTimestamp = Date.now();
         const newGuesses = [...guesses, result];
         const newTimestamps = [...(state.guessTimestamps || []), submitTimestamp];
         const newStatuses = getLetterStatuses(newGuesses);
         const won = upperGuess === finalTargetWord;
         const lost = newGuesses.length === maxAttempts;

         dispatch({
            type: "SUBMIT_GUESS",
            newGuesses,
            newStatuses,
            isWon: won,
            isLost: lost,
            timestamp: submitTimestamp,
         });

         setIsSaving(true);
         setRetryCount(0);

         try {
            let timeTaken: number | null = null;
            if (
               challenge.mode === "LIVE" &&
               effectiveMaxTime &&
               state.timeLeft !== null
            ) {
               timeTaken = effectiveMaxTime * 60 - state.timeLeft;
            }

            if (newGuesses.length === 1) {
               import("../../lib/telemetry").then(({ trackGameStarted }) => {
                  trackGameStarted(isMarathon ? "marathon" : "challenge");
               }).catch(() => {});
            }

            if (won || lost) {
               try {
                  import("../../lib/telemetry").then(({ trackGameCompleted }) => {
                     trackGameCompleted(isMarathon ? "marathon" : "challenge", { won });
                  });
               } catch (e) {
                  console.warn("Telemetry challenge completion tracking skipped:", e);
               }
            }

            let resultPayload: any;
            if (isMarathon) {
               if (won || lost) {
                  const skillScore = calculateSkillIndex({
                     attempts: newGuesses.length,
                     maxAttempts: maxAttempts,
                     usedHint: usedHint,
                     guesses: newGuesses,
                     gameDate: new Date().toISOString().split("T")[0],
                     hintRecord: hintRecord,
                  }).finalScore;
                  resultPayload = {
                     status: "completed",
                     score: skillScore,
                     attempts: newGuesses.length,
                     guesses: newGuesses,
                     guess_timestamps: newTimestamps,
                     hints_used: usedHint,
                     hint_record: hintRecord,
                     time_taken: timeTaken,
                     ...(challenge.is_shapeshifter
                        ? { target_words: updatedTargetWords }
                        : {}),
                  };
               } else {
                  resultPayload = {
                     status: "playing",
                     guesses: newGuesses,
                     guess_timestamps: newTimestamps,
                     attempts: newGuesses.length,
                     hints_used: usedHint,
                     hint_record: hintRecord,
                     ...(challenge.is_shapeshifter
                        ? { target_words: updatedTargetWords }
                        : {}),
                  };
               }
            } else {
               if (won || lost) {
                  const skillScore = calculateSkillIndex({
                     attempts: newGuesses.length,
                     maxAttempts: maxAttempts,
                     usedHint: usedHint,
                     guesses: newGuesses,
                     gameDate: new Date().toISOString().split("T")[0],
                     hintRecord: hintRecord,
                  }).finalScore;
                  resultPayload = {
                     status: "completed",
                     score: skillScore,
                     attempts: newGuesses.length,
                     guesses: newGuesses,
                     guess_timestamps: newTimestamps,
                     hints_used: usedHint,
                     hint_record: hintRecord,
                     time_taken: timeTaken,
                     ...(challenge.is_shapeshifter
                        ? { target_words: updatedTargetWords }
                        : {}),
                  };
               } else {
                  resultPayload = {
                     status: "playing",
                     score: 0,
                     attempts: newGuesses.length,
                     guesses: newGuesses,
                     guess_timestamps: newTimestamps,
                     hints_used: usedHint,
                     hint_record: hintRecord,
                     ...(challenge.is_shapeshifter
                        ? { target_words: updatedTargetWords }
                        : {}),
                  };
               }
            }

            // Save to localStorage immediately for robustness
            saveToLocal(resultPayload);

            let success = false;
            let attempt = 0;
            const maxSyncAttempts = 3;

            try {
               while (attempt < maxSyncAttempts && !success) {
                  if (attempt > 0) {
                     setRetryCount(attempt);
                      await new Promise((r) => setTimeout(r, RETRY.SYNC_DELAY));
                  }
                  success = await wrappedSubmitResult(
                     resultPayload,
                     isMarathon ? wordLength : undefined,
                     isMarathon ? gameIndex! : undefined,
                  );
                  attempt++;
               }
            } catch (e) {
               logger.error("[Engine] Error during guess submission sync", {
                  error: e,
               });
               success = false;
            }

            if (!success) {
               setSyncFailed(true);
               lastPayloadRef.current = {
                  payload: resultPayload,
                  wordLen: isMarathon ? wordLength : undefined,
                  gIdx: isMarathon ? gameIndex! : undefined,
               };
               triggerToast("Sync failed. Check connection.", TOAST_DURATION.VERY_LONG);
            } else {
               setSyncFailed(false);
               lastPayloadRef.current = null;
            }

            if (won || lost) {
               const transitionDelay = returnAnimationTime(wordLength) + 600;

               setTimeout(() => {
                  dispatch({ type: "STOP_REVEALING" });
triggerToast(
                     won ? "Completed! 🎉" : `The word was ${targetWord}`,
                     TOAST_DURATION.VERY_LONG,
                   );
                  if (isMarathon) {
                     if (onLengthComplete) onLengthComplete();
                  } else {
                     onFinish();
                  }
               }, transitionDelay);
            } else {
               const transitionDelay = returnAnimationTime(wordLength) + 600;
               setTimeout(() => {
                  dispatch({ type: "STOP_REVEALING" });
               }, transitionDelay);
            }
         } finally {
            setIsSaving(false);
            setRetryCount(0);
         }
      } finally {
         isSubmittingRef.current = false;
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [
      isGameOver,
      isSaving,
      state.currentGuess,
      state.timeLeft,
      wordLength,
      targetWord,
      guesses,
      challenge.mode,
      challenge.is_shapeshifter,
      effectiveMaxTime,
      isMarathon,
      triggerToast,
      usedHint,
      hintRecord,
      wrappedSubmitResult,
      saveToLocal,
      onLengthComplete,
      onFinish,
      ask,
      gameIndex,
      dispatch,
      targetWords,
      initialTargetWord,
      setTargetWords,
      setActiveTargetWord,
      maxAttempts,
      setIsSaving,
      setRetryCount,
      setSyncFailed,
      lastPayloadRef,
   ]);

   const handleHint = useCallback(async () => {
      if (isSaving) {
         triggerToast("Syncing latest game state, please wait...", TOAST_DURATION.SHORT);
         return;
      }
      if (isGameOver || usedHint) return;

      if (challenge.disable_hints) {
         triggerToast("Hints are disabled for this challenge.");
         return;
      }

      if (guesses.length < 2) {
         triggerToast("Hint unlocks after 2 attempts.", TOAST_DURATION.DEFAULT);
         return;
      }
      const isFinalGuess = guesses.length === maxAttempts - 1;
      if (!isFinalGuess && isHintDisabled(targetWord, guesses)) {
         triggerToast("Hint unlocks on your final guess when 1 letter remains.");
         return;
      }

      const hint = getHint(targetWord, guesses, {
         allowFinalRescue: isFinalGuess,
      });
      if (hint) {
         const hintWithRow = { ...hint, row: guesses.length };
         dispatch({ type: "SET_HINT", hint: hintWithRow });
triggerToast(
            `Hint: "${hint.letter}" at position ${hint.index + 1}.`,
            TOAST_DURATION.VERY_LONG,
          );

         setIsSaving(true);
         try {
            let resultPayload: any;
            if (isMarathon) {
               resultPayload = {
                  status: "playing",
                  guesses: guesses,
                  attempts: guesses.length,
                  hints_used: true,
                  hint_record: hintWithRow,
                  ...(challenge.is_shapeshifter
                     ? { target_words: targetWords }
                     : {}),
               };
            } else {
               resultPayload = {
                  status: "playing",
                  score: 0,
                  attempts: guesses.length,
                  guesses: guesses,
                  hints_used: true,
                  hint_record: hintWithRow,
                  ...(challenge.is_shapeshifter
                     ? { target_words: targetWords }
                     : {}),
               };
            }
            const success = await wrappedSubmitResult(
               resultPayload,
               isMarathon ? wordLength : undefined,
               isMarathon ? gameIndex! : undefined,
            );
            if (!success) triggerToast("Failed to save hint usage.", TOAST_DURATION.DEFAULT);
         } catch (e) {
            logger.error("[Engine] Error in handleHint sync", { error: e });
            triggerToast("Failed to save hint usage.", TOAST_DURATION.DEFAULT);
         } finally {
            setIsSaving(false);
         }
      }
   }, [
      isGameOver,
      isSaving,
      usedHint,
      challenge.disable_hints,
      guesses,
      maxAttempts,
      targetWord,
      triggerToast,
      dispatch,
      setIsSaving,
      isMarathon,
      wordLength,
      gameIndex,
      wrappedSubmitResult,
      targetWords,
   ]);

   const actions = useMemo(
      () => ({
         onChar,
         onDelete,
         onClearRow,
         onSetGuess,
         onEnter,
         handleHint,
         retrySync,
         onSetCursor,
         onSetEditIndex,
         onCursorLeft,
         onCursorRight,
      }),
      [
         onChar,
         onDelete,
         onClearRow,
         onSetGuess,
         onEnter,
         handleHint,
         retrySync,
         onSetCursor,
         onSetEditIndex,
         onCursorLeft,
         onCursorRight,
      ],
   );

   return { actions };
};
