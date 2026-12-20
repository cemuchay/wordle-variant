/* eslint-disable @typescript-eslint/no-explicit-any */
// src/store/useWordGridPvPStore.ts

import { create } from "zustand";
import { supabase } from "../lib/supabaseClient";
import type {
   GridCell,
   PlacedTile,
   WordGridPlayer,
} from "../utils/wordgrid/constants";
import { DEFAULT_GRID_SIZE } from "../utils/wordgrid/constants";
import {
   generateInitialTileBag,
   drawBalancedRack,
} from "../utils/wordgrid/bagBalancing";
import { WordGridPvPEngine } from "../utils/wordgrid/WordGridPvPEngine";
import { detectDraftConflicts } from "../utils/wordgrid/boardValidation";
import {
   scheduleWordGridDraftSave,
   cancelWordGridDraftSave,
   clearWordGridDraft,
   loadWordGridDraft,
} from "../utils/wordgrid/draftStorage";
import {
   findStaleMatchIds,
   isStaleMatch,
} from "../utils/wordgrid/staleMatches";
import formatUsername from "../utils/formatUsername";
import { safeLocalStorage } from "../utils/storage";
import {
   sendWordGridChallengeNotification,
   sendWordGridTurnNotification,
} from "../lib/clientPush";

export type WordGridPvPViewType =
   | "lobby"
   | "matchmaking"
   | "active"
   | "completed";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function resolveCachedUsername(userId?: string): string | undefined {
   if (typeof window === "undefined" || !userId) return undefined;
   try {
      const keys = Object.keys(localStorage);
      for (const k of keys) {
         if (k.startsWith("sb-") && k.endsWith("-auth-token")) {
            const raw = localStorage.getItem(k);
            if (raw) {
               const parsed = JSON.parse(raw);
               const u = parsed?.user;
               if (u?.id === userId) {
                  return u?.user_metadata?.username || u?.user_metadata?.full_name;
               }
            }
         }
      }
   } catch {
      // ignore
   }
   return undefined;
}

function isUuid(val: any): boolean {
   return (
      typeof val === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
         val,
      )
   );
}

function generateUUID(): string {
   if (
      typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
   ) {
      return crypto.randomUUID();
   }
   return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
   });
}

export function savePvPSnapshot(
   matchId: string | null,
   snapshot: Record<string, any>,
) {
   if (!matchId) return;
   try {
      const key = `wordgrid_pvp_snapshot_${matchId}`;
      safeLocalStorage.setItem(
         key,
         JSON.stringify({ ...snapshot, timestamp: Date.now() }),
      );
   } catch (e) {
      console.warn("[WordGridPvP] Save snapshot failed:", e);
   }
}

export function loadPvPSnapshot(
   matchId: string | null,
): Record<string, any> | null {
   if (!matchId) return null;
   try {
      const key = `wordgrid_pvp_snapshot_${matchId}`;
      const raw = safeLocalStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
         parsed &&
         parsed.timestamp &&
         Date.now() - parsed.timestamp > SEVEN_DAYS_MS
      ) {
         safeLocalStorage.removeItem(key);
         return null;
      }
      return parsed;
   } catch (e) {
      console.warn("[WordGridPvP] Load snapshot failed:", e);
   }
   return null;
}

export function clearPvPSnapshot(matchId: string | null) {
   if (!matchId) return;
   try {
      safeLocalStorage.removeItem(`wordgrid_pvp_snapshot_${matchId}`);
      clearWordGridDraft(matchId);
   } catch (e) {
      console.warn("[WordGridPvP] Clear snapshot failed:", e);
   }
}

let lastMoveTimer: any = null;

const LAST_MOVE_CLEAR_MS = 4000;

function startLastMoveTimer(set: (partial: any) => void) {
   if (lastMoveTimer) clearTimeout(lastMoveTimer);
   lastMoveTimer = setTimeout(() => {
      set({ lastMove: null });
   }, LAST_MOVE_CLEAR_MS);
}

// Client-owned expiry: mark this player's stale matches as abandoned.
async function abandonMatchesByIds(ids: string[]): Promise<void> {
   if (ids.length === 0) return;
   try {
      await supabase
         .from("wordgrid_matches")
         .update({
            status: "abandoned",
            completed_at: new Date().toISOString(),
         })
         .in("id", ids);
   } catch (e) {
      console.warn("[WordGridPvP] Stale match sweep failed:", e);
   }
}

interface WordGridPvPState {
   matchId: string | null;
   gridSize: number;
   maxPlayers: number;
   status: string;
   board: GridCell[];
   tileBag: string[];
   players: WordGridPlayer[];
   currentTurnIndex: number;
   currentTurn: string | null;
   moves: any[];
   role: "player1" | "player2" | null;

   view: WordGridPvPViewType;
   placedTiles: PlacedTile[];
   rack: string[];
   loading: boolean;
   error: string | null;
   pvpMatchesList: any[];
   lastMove: { coords: string[]; playerId: string } | null;
   conflictCoords: string[];

   // Actions
   setView: (view: WordGridPvPViewType) => void;
   resetGame: () => void;
   loadMatch: (matchId: string, currentUserId: string) => Promise<void>;
   updateFromMatchRecord: (
      record: any,
      currentUserId: string,
      opts?: { suppressNewMoveFx?: boolean },
   ) => void;
   loadMatchesList: (userId: string) => Promise<void>;

   // Board & Rack actions
   moveTileInGrid: (
      fromX: number,
      fromY: number,
      toX: number,
      toY: number,
   ) => void;
   placeTile: (x: number, y: number, letter: string) => void;
   placeBlankAs: (x: number, y: number, letter: string) => boolean;
   recallTile: (x: number, y: number) => void;
   recallAllTiles: () => void;
   shuffleRack: () => void;
   reorderRack: (fromIdx: number, toIdx: number) => void;

   submitMove: (
      userId: string,
      triggerToast: (msg: string, duration?: number, isLarge?: boolean) => void,
   ) => Promise<boolean>;
   hydrateLocalDraft: () => void;
   skipTurn: (
      userId: string,
      triggerToast?: (
         msg: string,
         duration?: number,
         isLarge?: boolean,
      ) => void,
   ) => Promise<void>;
   exchangeTiles: (
      userId: string,
      lettersToExchange: string[],
      triggerToast?: (
         msg: string,
         duration?: number,
         isLarge?: boolean,
      ) => void,
   ) => Promise<void>;
   resignMatch: (userId: string) => Promise<void>;
   startQueue: (
      userId: string,
      isRated: boolean,
      gridSize: number,
      targetPlayers: number,
      triggerToast: (msg: string, duration?: number) => void,
   ) => Promise<void>;
   cancelQueue: (userId: string) => Promise<void>;
   startDirectChallenge: (
      userId: string,
      opponentIds: string | string[],
      gridSize: number,
      triggerToast: (msg: string, duration?: number) => void,
   ) => Promise<void>;
}

export const useWordGridPvPStore = create<WordGridPvPState>((set, get) => {
   // Re-run conflict detection against the committed board and schedule the
   // debounced local-draft save after any draft-mutating action.
   const syncDraftFx = () => {
      const { matchId, placedTiles, board, gridSize } = get();
      scheduleWordGridDraftSave(matchId, () => {
         const cur = useWordGridPvPStore.getState();
         if (cur.matchId !== matchId) return null;
         return {
            placedTiles: cur.placedTiles,
            rack: cur.rack,
            savedAt: Date.now(),
         };
      });
      set({
         conflictCoords: detectDraftConflicts(placedTiles, board, gridSize),
      });
   };

   return {
   matchId: null,
   gridSize: DEFAULT_GRID_SIZE,
   maxPlayers: 2,
   status: "waiting",
   board: [],
   tileBag: [],
   players: [],
   currentTurnIndex: 0,
   currentTurn: null,
   moves: [],
   role: null,

   view: "lobby",
   placedTiles: [],
   rack: [],
   loading: false,
   error: null,
   pvpMatchesList: [],
   lastMove: null,
   conflictCoords: [],

   setView: (view) => set({ view }),

   resetGame: () => {
      cancelWordGridDraftSave(get().matchId);
      clearPvPSnapshot(get().matchId);
      if (lastMoveTimer) clearTimeout(lastMoveTimer);
      set({
         matchId: null,
         gridSize: DEFAULT_GRID_SIZE,
         maxPlayers: 2,
         status: "waiting",
         board: [],
         tileBag: [],
         players: [],
         currentTurnIndex: 0,
         currentTurn: null,
         moves: [],
         role: null,
         view: "lobby",
         placedTiles: [],
         rack: [],
         loading: false,
         error: null,
         lastMove: null,
         conflictCoords: [],
      });
   },

   loadMatch: async (matchId, currentUserId) => {
      get().resetGame();
      set({ loading: true, error: null });
      const local = loadPvPSnapshot(matchId);
      if (local) {
         get().updateFromMatchRecord(local, currentUserId, {
            suppressNewMoveFx: true,
         });
      }
      try {
         const { data, error } = await supabase
            .from("wordgrid_matches")
            .select(
               `*, player1:player1_id(id, username, avatar_url), player2:player2_id(id, username, avatar_url)`,
            )
            .eq("id", matchId)
            .single();
         if (error) throw error;
         if (data) {
            let record = data;
            // Expired while away: cancel instead of resuming
            if (isStaleMatch(record)) {
               await abandonMatchesByIds([record.id]);
               record = {
                  ...record,
                  status: "abandoned",
                  completed_at: new Date().toISOString(),
               };
            }
            get().updateFromMatchRecord(record, currentUserId, {
               suppressNewMoveFx: true,
            });
         }
      } catch (e: any) {
         console.warn("[WordGridPvP] loadMatch network error:", e);
         if (!local) set({ error: e.message });
      } finally {
         get().hydrateLocalDraft();
         set({ loading: false });
      }
   },

   updateFromMatchRecord: (record, currentUserId, opts) => {
      const isP1 = record.player1_id === currentUserId || !record.player1_id;
      const isP2 = !isP1 && record.player2_id === currentUserId;
      const role = isP1 ? "player1" : isP2 ? "player2" : null;

      // Preserve any in-progress local draft across incoming board updates
      const prevPlacedTiles = get().placedTiles;
      const keepDraft = prevPlacedTiles.length > 0;

      let playersList: WordGridPlayer[] = record.players_data || [];
      if (playersList.length === 0) {
         playersList = [
            {
               id: record.player1_id,
               username: record.player1?.username || "Player 1",
               score: record.p1_score || 0,
               rack: record.p1_rack || [],
            },
            {
               id: record.player2_id,
               username: record.player2?.username || "Player 2",
               score: record.p2_score || 0,
               rack: record.p2_rack || [],
            },
         ];
      }

      const activePlayer = playersList.find((p) => p.id === currentUserId);
      const committedRack = activePlayer
         ? activePlayer.rack
         : (isP1 ? record.p1_rack : record.p2_rack) || [];

      const turnIndex = record.current_turn_index ?? 0;
      const currentTurn =
         record.current_turn || playersList[turnIndex]?.id || currentUserId;

      const newBoard = record.board || [];
      const newMoves = record.moves || [];
      const prevMovesCount = get().moves?.length || 0;

      let lastMove = get().lastMove;
      const suppressFx = !!opts?.suppressNewMoveFx;
      if (!suppressFx && newMoves.length > prevMovesCount) {
         const lastMoveRecord = newMoves[newMoves.length - 1];
         if (lastMoveRecord) {
            // Highlight the latest play regardless of who made it
            lastMove = {
               coords: Array.isArray(lastMoveRecord.coords)
                  ? lastMoveRecord.coords
                  : [],
               playerId: lastMoveRecord.player_id,
            };
            startLastMoveTimer(set);

            if (lastMoveRecord.player_id !== currentUserId) {
               const word =
                  lastMoveRecord.primary_word ||
                  lastMoveRecord.word ||
                  "a word";
               const isSwap =
                  typeof word === "string" && word.includes("Swapped");
               const opponent = playersList.find(
                  (p) => p.id === lastMoveRecord.player_id,
               );
               const isP1 = record.player1_id === lastMoveRecord.player_id;
               const isP2 = record.player2_id === lastMoveRecord.player_id;
               const oppName =
                  opponent?.username && opponent.username !== "Player 1" && opponent.username !== "Player 2"
                     ? opponent.username
                     : isP1 && record.player1?.username
                     ? record.player1.username
                     : isP2 && record.player2?.username
                     ? record.player2.username
                     : opponent?.username ||
                       record.player1?.username ||
                       record.player2?.username ||
                       "Opponent";

               window.dispatchEvent(
                  new CustomEvent("opponent-played-move", {
                     detail: {
                        playerName: oppName,
                        playerId: lastMoveRecord.player_id,
                        word,
                        score: lastMoveRecord.score || 0,
                        isSwap,
                     },
                  }),
               );
            }
         }
      }

      // Flag drafted tiles that now conflict with the updated board
      const conflictCoords = keepDraft
         ? detectDraftConflicts(prevPlacedTiles, newBoard, record.grid_size || DEFAULT_GRID_SIZE)
         : [];

      const snapshot = {
         matchId: record.id,
         gridSize: record.grid_size || DEFAULT_GRID_SIZE,
         maxPlayers: record.max_players || 2,
         role: role as "player1" | "player2" | null,
         status: record.status,
         board: newBoard,
         tileBag: record.tile_bag || [],
         players: playersList,
         currentTurnIndex: turnIndex,
         currentTurn,
         moves: newMoves,
         view: (record.status === "completed" || record.status === "abandoned"
            ? "completed"
            : "active") as WordGridPvPViewType,
         placedTiles: keepDraft ? prevPlacedTiles : [],
         // Keep the working rack when a draft exists (it already excludes drafted letters)
         rack: keepDraft ? get().rack : committedRack,
         loading: false,
         lastMove,
         conflictCoords,
      };

      set(snapshot);
      savePvPSnapshot(record.id, snapshot);
   },

   hydrateLocalDraft: () => {
      const { matchId, status, board, rack, gridSize } = get();
      if (!matchId || status === "completed") return;
      const draft = loadWordGridDraft(matchId);
      if (!draft || draft.placedTiles.length === 0) return;

      const inBounds = (n: number) =>
         Number.isInteger(n) && n >= 0 && n < gridSize;
      const boardKeys = new Set(board.map((c) => `${c.x},${c.y}`));

      const remainingRack = [...rack];
      const restoredTiles: PlacedTile[] = [];
      draft.placedTiles.forEach((t) => {
         if (!inBounds(t.x) || !inBounds(t.y)) return;
         if (boardKeys.has(`${t.x},${t.y}`)) return;
         const idx = remainingRack.indexOf(t.letter);
         if (idx !== -1) {
            remainingRack.splice(idx, 1);
            restoredTiles.push({ x: t.x, y: t.y, letter: t.letter });
         }
      });

      if (restoredTiles.length === 0) {
         clearWordGridDraft(matchId);
         return;
      }

      set({
         placedTiles: restoredTiles,
         rack: remainingRack,
         conflictCoords: detectDraftConflicts(restoredTiles, board, gridSize),
      });
   },

   loadMatchesList: async (userId: string) => {
      if (!userId) return;

      // Instantly populate from local cache if present
      const cacheKey = `wordgrid_pvp_matches_${userId}`;
      try {
         const cached = safeLocalStorage.getItem(cacheKey);
         if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
               set({ pvpMatchesList: parsed });
            }
         }
      } catch (e) {
         console.warn("[WordGridPvP] loadMatchesList cache error:", e);
      }

      try {
         const { data, error } = await supabase
            .from("wordgrid_matches")
            .select(
               `*, player1:player1_id(id, username, avatar_url), player2:player2_id(id, username, avatar_url)`,
            )
            .or(`player1_id.eq.${userId},player2_id.eq.${userId},players_data.cs.[{"id":"${userId}"}]`)
            .eq("is_bot_match", false)
            .order("created_at", { ascending: false });
         if (error) throw error;

         let rows = data || [];
         // Auto-cancel own stale matches (client-side sweep, no server schedule)
         const staleIds = findStaleMatchIds(rows);
         if (staleIds.length > 0) {
            await abandonMatchesByIds(staleIds);
            rows = rows.map((m) =>
               staleIds.includes(m.id) ? { ...m, status: "abandoned" } : m,
            );
         }
         set({ pvpMatchesList: rows });
         safeLocalStorage.setItem(cacheKey, JSON.stringify(rows));
      } catch (e) {
         console.warn("[WordGridPvP] loadMatchesList error:", e);
      }
   },

   moveTileInGrid: (fromX, fromY, toX, toY) => {
      const { placedTiles, board } = get();
      const isOccupied =
         board.some((c) => c.x === toX && c.y === toY) ||
         placedTiles.some((t) => t.x === toX && t.y === toY);
      if (isOccupied) return;

      const tileIdx = placedTiles.findIndex(
         (t) => t.x === fromX && t.y === fromY,
      );
      if (tileIdx === -1) return;

      const newPlaced = [...placedTiles];
      newPlaced[tileIdx] = { ...newPlaced[tileIdx], x: toX, y: toY };
      set({ placedTiles: newPlaced });
      syncDraftFx();
   },

   placeTile: (x, y, letter) => {
      const { rack, placedTiles } = get();
      const idx = rack.findIndex((l) => l === letter);
      if (idx === -1) return;

      const newRack = [...rack];
      newRack.splice(idx, 1);
      set({
         placedTiles: [...placedTiles, { x, y, letter }],
         rack: newRack,
      });
      syncDraftFx();
   },

   // Scrabble blank: consumes one '_' and stores the assigned letter in
   // lowercase — the raw-letter pipeline scores lowercase tiles as 0.
   placeBlankAs: (x, y, letter) => {
      const chosen = letter.trim().toUpperCase();
      if (!/^[A-Z]$/.test(chosen)) return false;
      const { rack, placedTiles } = get();
      const blankIdx = rack.indexOf('_');
      if (blankIdx === -1) return false;

      const newRack = [...rack];
      newRack.splice(blankIdx, 1);
      set({
         placedTiles: [...placedTiles, { x, y, letter: chosen.toLowerCase() }],
         rack: newRack,
      });
      syncDraftFx();
      return true;
   },

   recallTile: (x, y) => {
      const { rack, placedTiles } = get();
      const tileIdx = placedTiles.findIndex((t) => t.x === x && t.y === y);
      if (tileIdx === -1) return;

      const tile = placedTiles[tileIdx];
      const newPlaced = [...placedTiles];
      newPlaced.splice(tileIdx, 1);
      // Assigned blanks (stored lowercase) go back to the rack as '_'
      const backToRack = /[a-z]/.test(tile.letter) ? '_' : tile.letter;
      set({
         placedTiles: newPlaced,
         rack: [...rack, backToRack],
      });
      syncDraftFx();
   },

   recallAllTiles: () => {
      const { rack, placedTiles } = get();
      set({
         placedTiles: [],
         rack: [
            ...rack,
            ...placedTiles.map((t) => (/^[a-z]$/.test(t.letter) ? '_' : t.letter)),
         ],
      });
      syncDraftFx();
   },

   shuffleRack: () => {
      const { rack } = get();
      const newRack = [...rack];
      for (let i = newRack.length - 1; i > 0; i--) {
         const j = Math.floor(Math.random() * (i + 1));
         [newRack[i], newRack[j]] = [newRack[j], newRack[i]];
      }
      set({ rack: newRack });
      syncDraftFx();
   },

   reorderRack: (fromIdx, toIdx) => {
      const { rack } = get();
      if (
         fromIdx < 0 ||
         fromIdx >= rack.length ||
         toIdx < 0 ||
         toIdx >= rack.length ||
         fromIdx === toIdx
      )
         return;
      const newRack = [...rack];
      const [moved] = newRack.splice(fromIdx, 1);
      newRack.splice(toIdx, 0, moved);
      set({ rack: newRack });
      syncDraftFx();
   },

   submitMove: async (userId, triggerToast) => {
      const state = get();
      if (!state.matchId || state.currentTurn !== userId) return false;

      const pvpRes = await WordGridPvPEngine.processPlayerMove(
         {
            matchId: state.matchId,
            gridSize: state.gridSize,
            maxPlayers: state.maxPlayers,
            status: state.status,
            board: state.board,
            tileBag: state.tileBag,
            players: state.players,
            currentTurnIndex: state.currentTurnIndex,
            currentTurn: state.currentTurn,
            moves: state.moves,
         },
         userId,
         state.placedTiles,
         triggerToast,
      );

      if (!pvpRes.success || !pvpRes.updatedState || !pvpRes.payloadToSave)
         return false;

      const activePlayer = pvpRes.updatedState.players?.find(
         (p) => p.id === userId,
      );
      const savedMoves = pvpRes.payloadToSave.moves as
         | { coords?: string[] }[]
         | undefined;
      const updatedState = {
         ...state,
         ...pvpRes.updatedState,
         placedTiles: [],
         rack: activePlayer?.rack || state.rack,
         conflictCoords: [],
         lastMove: {
            coords: savedMoves?.[savedMoves.length - 1]?.coords || [],
            playerId: userId,
         },
      };

      set(updatedState);
      savePvPSnapshot(state.matchId, updatedState);
      startLastMoveTimer(set);
      clearWordGridDraft(state.matchId);

      const safePayload = {
         ...pvpRes.payloadToSave,
         current_turn: isUuid(pvpRes.payloadToSave?.current_turn)
            ? pvpRes.payloadToSave.current_turn
            : null,
      };

      supabase
         .from("wordgrid_matches")
         .update(safePayload)
         .eq("id", state.matchId)
         .then(({ error }) => {
            if (error) {
               console.warn("[WordGridPvP] Async DB update error:", error);
               triggerToast?.(
                  `Cloud sync warning: ${error.message || "Failed to update match"}`,
                  4000,
               );
            }
         });

      // Notify opponent that it is their turn
      const nextTurnUserId = updatedState.currentTurn;
      const isCompleted = updatedState.status === "completed";
      const currentPlayer = state.players.find((p) => p.id === userId);
      const rawPlayerName =
         currentPlayer?.username ||
         resolveCachedUsername(userId) ||
         "Your opponent";
      const playerName = formatUsername(rawPlayerName) || "Your opponent";

      if (
         nextTurnUserId &&
         isUuid(nextTurnUserId) &&
         nextTurnUserId !== userId
      ) {
         const moveCount = updatedState.moves?.length || 0;
         sendWordGridTurnNotification(
            nextTurnUserId,
            playerName,
            state.matchId,
            isCompleted,
            false,
            moveCount,
         );
      }

      // Record WordGrid PvP engagement (submitting an async turn counts as a meaningful play session)
      void import("../lib/telemetry")
         .then(({ trackGameStarted, trackGameCompleted }) => {
            if ((updatedState.moves?.length || 0) <= 1) {
               trackGameStarted("wordgrid");
            }
            // In async WordGrid PvP, each submitted human turn or completed board is a high-value retention completion
            trackGameCompleted("wordgrid");
         })
         .catch(() => {});

      return true;
   },

   exchangeTiles: async (userId, lettersToExchange, triggerToast) => {
      const state = get();
      if (!state.matchId || state.currentTurn !== userId) return;

      const exRes = await WordGridPvPEngine.processTileExchange(
         {
            matchId: state.matchId,
            gridSize: state.gridSize,
            maxPlayers: state.maxPlayers,
            status: state.status,
            board: state.board,
            tileBag: state.tileBag,
            players: state.players,
            currentTurnIndex: state.currentTurnIndex,
            currentTurn: state.currentTurn,
            moves: state.moves,
         },
         userId,
         lettersToExchange,
      );

      if (!exRes.success || !exRes.updatedState || !exRes.payloadToSave) return;

      const activePlayer = exRes.updatedState.players?.find(
         (p) => p.id === userId,
      );
      const updatedState = {
         ...state,
         ...exRes.updatedState,
         placedTiles: [],
         rack: activePlayer?.rack || state.rack,
         conflictCoords: [],
      };

      set(updatedState);
      savePvPSnapshot(state.matchId, updatedState);
      clearWordGridDraft(state.matchId);

      const safeExPayload = {
         ...exRes.payloadToSave,
         current_turn: isUuid(exRes.payloadToSave?.current_turn)
            ? exRes.payloadToSave.current_turn
            : null,
      };

      supabase
         .from("wordgrid_matches")
         .update(safeExPayload)
         .eq("id", state.matchId)
         .then(({ error }) => {
            if (error) {
               console.warn("[WordGridPvP] Async DB exchange error:", error);
               triggerToast?.(
                  `Cloud sync warning: ${error.message || "Failed to exchange tiles"}`,
                  4000,
               );
            }
         });

      // Notify opponent that it is their turn after exchange
      const nextTurnUserId = updatedState.currentTurn;
      const currentPlayer = state.players.find((p) => p.id === userId);
      const rawPlayerName =
         currentPlayer?.username ||
         resolveCachedUsername(userId) ||
         "Your opponent";
      const playerName = formatUsername(rawPlayerName) || "Your opponent";

      if (
         nextTurnUserId &&
         isUuid(nextTurnUserId) &&
         nextTurnUserId !== userId
      ) {
         const moveCount = updatedState.moves?.length || 0;
         sendWordGridTurnNotification(
            nextTurnUserId,
            playerName,
            state.matchId,
            false,
            true,
            moveCount,
         );
      }
   },

   skipTurn: async (userId, triggerToast) => {
      const state = get();
      if (!state.matchId || state.currentTurn !== userId) return;

      const skipRes = WordGridPvPEngine.processSkipTurn(
         {
            matchId: state.matchId,
            gridSize: state.gridSize,
            maxPlayers: state.maxPlayers,
            status: state.status,
            board: state.board,
            tileBag: state.tileBag,
            players: state.players,
            currentTurnIndex: state.currentTurnIndex,
            currentTurn: state.currentTurn,
            moves: state.moves,
         },
         userId,
      );

      if (!skipRes.success || !skipRes.updatedState || !skipRes.payloadToSave) return;

      // Recall any placed tiles back to rack
      const recalledRack = [...state.rack, ...state.placedTiles.map((t) => t.letter)];
      const updatedState = {
         ...state,
         ...skipRes.updatedState,
         placedTiles: [],
         rack: recalledRack,
         conflictCoords: [],
      };

      set(updatedState);
      savePvPSnapshot(state.matchId, updatedState);
      clearWordGridDraft(state.matchId);

      const safePayload = {
         ...skipRes.payloadToSave,
         current_turn: isUuid(skipRes.payloadToSave?.current_turn)
            ? skipRes.payloadToSave.current_turn
            : null,
      };

      supabase
         .from("wordgrid_matches")
         .update(safePayload)
         .eq("id", state.matchId)
         .then(({ error }) => {
            if (error) {
               console.warn("[WordGridPvP] Async DB skip turn error:", error);
               triggerToast?.(
                  `Cloud sync warning: ${error.message || "Failed to skip turn"}`,
                  4000,
               );
            }
         });

      // Notify opponent that it is their turn after skip
      const nextTurnUserId = updatedState.currentTurn;
      const currentPlayer = state.players.find((p) => p.id === userId);
      const rawPlayerName =
         currentPlayer?.username ||
         resolveCachedUsername(userId) ||
         "Your opponent";
      const playerName = formatUsername(rawPlayerName) || "Your opponent";

      if (
         nextTurnUserId &&
         isUuid(nextTurnUserId) &&
         nextTurnUserId !== userId
      ) {
         const moveCount = updatedState.moves?.length || 0;
         sendWordGridTurnNotification(
            nextTurnUserId,
            playerName,
            state.matchId,
            false,
            true,
            moveCount,
         );
      }
   },

   resignMatch: async (_userId) => {
      const { matchId } = get();
      if (!matchId) return;
      set({ status: "completed", view: "completed" });
      savePvPSnapshot(matchId, { ...get(), status: "completed" });
      supabase
         .from("wordgrid_matches")
         .update({ status: "completed" })
         .eq("id", matchId);
   },

   startQueue: async (
      userId,
      _isRated,
      gridSize,
      targetPlayers,
      _triggerToast,
   ) => {
      set({ loading: true, view: "matchmaking" });
      try {
         const matchId = generateUUID();
         const initialBag = generateInitialTileBag();
         const { rack: p1Rack, newBag } = await drawBalancedRack(
            initialBag,
            [],
            7,
            true,
         );

         const payload = {
            id: matchId,
            player1_id: userId,
            status: "pending",
            grid_size: gridSize,
            max_players: targetPlayers,
            board: [],
            tile_bag: newBag,
            p1_rack: p1Rack,
            p1_score: 0,
            current_turn: userId,
            current_turn_index: 0,
            moves: [],
         };

         const { data, error } = await supabase
            .from("wordgrid_matches")
            .insert(payload)
            .select()
            .single();
         if (error) throw error;

         get().updateFromMatchRecord(data, userId);
      } catch (e: any) {
         console.error("[WordGridPvP] startQueue error:", e);
         set({ error: e.message, loading: false, view: "lobby" });
      }
   },

   cancelQueue: async () => {
      set({ loading: false, view: "lobby" });
   },

   startDirectChallenge: async (userId, opponentIds, gridSize, triggerToast) => {
      set({ loading: true });
      try {
         const matchId = generateUUID();
         let currentBag = generateInitialTileBag();
         const oppList = Array.isArray(opponentIds) ? opponentIds : [opponentIds];
         const primaryOpponentId = oppList[0];
         const allPlayerIds = [userId, ...oppList];

         // Query profiles for all participants to get accurate avatars & usernames
         const { data: profilesData } = await supabase
            .from("profiles")
            .select("id, username, avatar_url")
            .in("id", allPlayerIds);

         const profilesMap: Record<string, { username: string; avatar_url: string | null }> = {};
         (profilesData || []).forEach((p) => {
            profilesMap[p.id] = { username: p.username, avatar_url: p.avatar_url };
         });

         // Draw racks for all players
         const playersData: WordGridPlayer[] = [];
         for (const pId of allPlayerIds) {
            const { rack: pRack, newBag } = await drawBalancedRack(
               currentBag,
               [],
               7,
               true,
            );
            currentBag = newBag;
            const prof = profilesMap[pId];
            playersData.push({
               id: pId,
               username: prof?.username || resolveCachedUsername(pId) || (pId === userId ? "You" : "Player"),
               avatar_url: prof?.avatar_url || undefined,
               score: 0,
               rack: pRack,
            });
         }

         const p1Rack = playersData[0]?.rack || [];
         const p2Rack = playersData[1]?.rack || [];

         const payload = {
            id: matchId,
            player1_id: userId,
            player2_id: primaryOpponentId,
            status: "active",
            grid_size: gridSize,
            max_players: allPlayerIds.length,
            players_data: playersData,
            board: [],
            tile_bag: currentBag,
            p1_rack: p1Rack,
            p2_rack: p2Rack,
            p1_score: 0,
            p2_score: 0,
            current_turn: userId,
            current_turn_index: 0,
            moves: [],
         };

         const { data, error } = await supabase
            .from("wordgrid_matches")
            .insert(payload)
            .select(`*, player1:player1_id(id, username, avatar_url), player2:player2_id(id, username, avatar_url)`)
            .single();
         if (error) throw error;

         get().updateFromMatchRecord(data, userId);

         // Send challenge notifications to all opponents via clientPush
         const challengerName =
            profilesMap[userId]?.username ||
            (data as any)?.player1?.username ||
            resolveCachedUsername(userId) ||
            "A player";

         for (const oppId of oppList) {
            sendWordGridChallengeNotification(
               oppId,
               formatUsername(challengerName) || "A player",
               gridSize,
               matchId,
            );
         }

         triggerToast(
            oppList.length > 1
               ? `Direct challenge started with ${oppList.length} opponents!`
               : "Direct challenge started!"
         );
      } catch (e: any) {
         console.error("[WordGridPvP] Direct challenge error:", e);
         set({ error: e.message });
      } finally {
         set({ loading: false });
      }
   },
   };
});
