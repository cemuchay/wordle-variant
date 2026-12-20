import { supabase } from "../../lib/supabaseClient";
import { safeLocalStorage } from "../../utils/storage";
import { CATEGORIES } from "./constants";
import { loadClickData, type TopicClickData } from "./categorySelectConstants";
import { getLevelProgressFromXp } from "./quizupRanking";
import type {
   NudgeFeedbackState,
   PlayHabitsState,
   TopicCategoryProgress,
   TopicRecentMatch,
} from "./types";

const LOCAL_STORAGE_KEY = "wordup_topic_affinity_v1";
const SESSION_RHYTHM_KEY = "wordup_session_rhythm_v1";
const MAX_RECENT_MATCHES_PER_TOPIC = 12;
const MAX_RECENT_SEQUENCE = 25;
const BASE_LOBBY_COOLDOWN_MS = 4 * 60 * 1000; // 4 minutes
const DISMISS_GLOBAL_COOLDOWN_MS = 12 * 60 * 1000; // 12 minutes
const CATEGORY_DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PlayerHabitArchetype = "specialist" | "balanced" | "explorer";

export interface LocalTopicPerfEntry {
   totalQuestions: number;
   correctQuestions: number;
   totalCorrectTimeMs: number;
   recentMatches: TopicRecentMatch[];
   lastPlayedAt: number;
}

export interface LocalTopicAffinityStore {
   topics: Record<string, LocalTopicPerfEntry>;
   playHabits: PlayHabitsState;
}

export interface SessionRhythmState {
   consecutiveLosses: number;
   lastCategory: string | null;
   sameTopicRunCount: number;
   updatedAt: number;
}

export interface TopicStrengthScore {
   category: string;
   score: number;
   inferredScore: number;
   qualified: boolean;
   gamesPlayed: number;
   rawAccuracy: number | null;
   smoothedAccuracy: number;
   smoothedWinRate: number;
   speedScore: number;
   momentumScore: number;
   lastPlayedAt: number;
   isAdjacent: boolean;
}

export interface PlayHabitProfile {
   archetype: PlayerHabitArchetype;
   explorationIndex: number;
   sampleSize: number;
   currentRunCategory: string | null;
   currentRunLength: number;
   dominantCategories: string[];
}

export interface TopicNudgeSuggestion {
   categoryId: string;
   categoryName: string;
   promptText: string;
   ctaText: string;
   /** Internal classification (never rendered in UI). */
   _kind: "comfort" | "adjacent";
   /** Internal score (never rendered in UI). */
   _score: number;
}

const VALID_CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));

/**
 * Curated cross-topic skill & interest overlap graph across all 20 active WordUp categories.
 * Weights reflect cognitive/domain similarity (0..1) so high performance in one arena
 * accurately predicts a feel-good experience in adjacent arenas.
 */
export const TOPIC_AFFINITY_MAP: Record<string, Record<string, number>> = {
   mixed: {
      reverse_wordle: 0.88,
      english_language: 0.85,
      general_knowledge: 0.55,
   },
   reverse_wordle: {
      mixed: 0.88,
      english_language: 0.72,
      maths: 0.45,
   },
   maths: {
      advanced_maths: 0.9,
      physics: 0.78,
      computers: 0.68,
      chemistry: 0.58,
   },
   advanced_maths: {
      maths: 0.9,
      physics: 0.82,
      computers: 0.72,
      chemistry: 0.55,
   },
   english_language: {
      mixed: 0.85,
      reverse_wordle: 0.72,
      mythology: 0.52,
      history: 0.48,
   },
   flag_bearer: {
      geography: 0.9,
      country_shapes: 0.88,
      landmarks: 0.84,
      logos: 0.72,
      signs_symbols: 0.68,
      "global-politics": 0.58,
      football_kits: 0.62,
   },
   logos: {
      signs_symbols: 0.88,
      emoji_blitz: 0.82,
      color_eye: 0.8,
      flag_bearer: 0.72,
      football_kits: 0.76,
      country_shapes: 0.68,
      landmarks: 0.68,
   },
   chemistry: {
      physics: 0.76,
      anatomy: 0.68,
      maths: 0.55,
   },
   football: {
      sports: 0.92,
      flag_bearer: 0.55,
      geography: 0.45,
   },
   sports: {
      football: 0.92,
      geography: 0.45,
      general_knowledge: 0.5,
   },
   geography: {
      flag_bearer: 0.9,
      "global-politics": 0.72,
      history: 0.62,
      general_knowledge: 0.55,
   },
   bible: {
      history: 0.65,
      mythology: 0.62,
      english_language: 0.45,
   },
   physics: {
      maths: 0.78,
      advanced_maths: 0.82,
      chemistry: 0.76,
      computers: 0.58,
   },
   "global-politics": {
      history: 0.78,
      geography: 0.72,
      general_knowledge: 0.6,
      flag_bearer: 0.55,
   },
   history: {
      mythology: 0.76,
      "global-politics": 0.78,
      bible: 0.65,
      geography: 0.62,
   },
   general_knowledge: {
      history: 0.6,
      geography: 0.6,
      television: 0.58,
      logos: 0.55,
      "global-politics": 0.55,
   },
   television: {
      video_games: 0.72,
      general_knowledge: 0.64,
      logos: 0.58,
   },
   video_games: {
      television: 0.72,
      computers: 0.66,
      logos: 0.58,
   },
   computers: {
      maths: 0.68,
      advanced_maths: 0.7,
      video_games: 0.66,
      physics: 0.58,
   },
   mythology: {
      history: 0.76,
      bible: 0.62,
      english_language: 0.48,
      general_knowledge: 0.48,
   },
   anatomy: {
      chemistry: 0.68,
      animals: 0.62,
      sports: 0.48,
      physics: 0.45,
   },
   country_shapes: {
      flag_bearer: 0.94,
      landmarks: 0.88,
      geography: 0.86,
      logos: 0.68,
      signs_symbols: 0.62,
   },
   signs_symbols: {
      logos: 0.88,
      emoji_blitz: 0.82,
      color_eye: 0.8,
      flag_bearer: 0.68,
      country_shapes: 0.62,
   },
   emoji_blitz: {
      logos: 0.82,
      signs_symbols: 0.82,
      color_eye: 0.78,
      animals: 0.72,
      landmarks: 0.64,
   },
   color_eye: {
      logos: 0.8,
      signs_symbols: 0.8,
      emoji_blitz: 0.78,
      animals: 0.66,
      football_kits: 0.64,
   },
   football_kits: {
      football: 0.94,
      logos: 0.76,
      flag_bearer: 0.68,
      sports: 0.66,
      color_eye: 0.64,
   },
   landmarks: {
      country_shapes: 0.88,
      flag_bearer: 0.84,
      geography: 0.86,
      history: 0.64,
      logos: 0.68,
   },
   animals: {
      dinosaurs: 0.84,
      emoji_blitz: 0.72,
      color_eye: 0.66,
      anatomy: 0.62,
      geography: 0.58,
      landmarks: 0.56,
   },
   space_cosmos: {
      physics: 0.74,
      dinosaurs: 0.72,
      shapes_time: 0.68,
      geography: 0.62,
      landmarks: 0.56,
   },
   dinosaurs: {
      animals: 0.84,
      space_cosmos: 0.72,
      history: 0.62,
      cartoons_animation: 0.64,
   },
   shapes_time: {
      color_eye: 0.82,
      signs_symbols: 0.78,
      maths: 0.74,
      space_cosmos: 0.68,
   },
   cartoons_animation: {
      movies: 0.84,
      superheroes: 0.8,
      emoji_blitz: 0.78,
      television: 0.72,
      video_games: 0.68,
   },
   world_foods: {
      geography: 0.74,
      naija_culture: 0.78,
      landmarks: 0.68,
      health_fitness: 0.66,
      emoji_blitz: 0.64,
   },
   superheroes: {
      movies: 0.86,
      cartoons_animation: 0.8,
      mythology: 0.72,
      video_games: 0.72,
      logos: 0.66,
   },
   movies: {
      television: 0.86,
      superheroes: 0.86,
      cartoons_animation: 0.84,
      music: 0.76,
      emoji_blitz: 0.72,
   },
   music: {
      naija_culture: 0.86,
      movies: 0.76,
      television: 0.68,
      general_knowledge: 0.62,
   },
   naija_culture: {
      music: 0.86,
      world_foods: 0.78,
      movies: 0.74,
      football: 0.68,
      general_knowledge: 0.64,
   },
   car_brands: {
      logos: 0.9,
      signs_symbols: 0.82,
      football_kits: 0.72,
      sports: 0.64,
   },
   business_finance: {
      maths: 0.74,
      logos: 0.7,
      "global-politics": 0.68,
      psychology_mind: 0.66,
      computers: 0.62,
   },
   psychology_mind: {
      anatomy: 0.72,
      health_fitness: 0.72,
      business_finance: 0.66,
      general_knowledge: 0.64,
      english_language: 0.54,
   },
   health_fitness: {
      anatomy: 0.82,
      world_foods: 0.66,
      psychology_mind: 0.72,
      sports: 0.7,
   },
};

function clamp(v: number, min: number, max: number): number {
   return Math.min(max, Math.max(min, v));
}

function emptyStore(): LocalTopicAffinityStore {
   return {
      topics: {},
      playHabits: {
         recent_sequence: [],
         nudge_state: {},
      },
   };
}

export function loadLocalTopicAffinityStore(): LocalTopicAffinityStore {
   try {
      const raw = safeLocalStorage.getItem(LOCAL_STORAGE_KEY);
      if (!raw) return emptyStore();
      const parsed = JSON.parse(raw) as Partial<LocalTopicAffinityStore>;
      return {
         topics: parsed?.topics && typeof parsed.topics === "object" ? parsed.topics : {},
         playHabits: {
            recent_sequence: Array.isArray(parsed?.playHabits?.recent_sequence)
               ? parsed.playHabits.recent_sequence.filter((x): x is string => typeof x === "string")
               : [],
            nudge_state:
               parsed?.playHabits?.nudge_state && typeof parsed.playHabits.nudge_state === "object"
                  ? parsed.playHabits.nudge_state
                  : {},
         },
      };
   } catch {
      return emptyStore();
   }
}

export function saveLocalTopicAffinityStore(store: LocalTopicAffinityStore): void {
   try {
      safeLocalStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
   } catch {
      /* non-fatal */
   }
}

export function loadSessionRhythm(now: number = Date.now()): SessionRhythmState {
   try {
      const raw = safeLocalStorage.getItem(SESSION_RHYTHM_KEY);
      if (!raw) {
         return { consecutiveLosses: 0, lastCategory: null, sameTopicRunCount: 0, updatedAt: now };
      }
      const parsed = JSON.parse(raw) as Partial<SessionRhythmState>;
      // Reset session rhythm if inactive for > 45 minutes
      if (parsed.updatedAt && now - parsed.updatedAt > 45 * 60 * 1000) {
         return { consecutiveLosses: 0, lastCategory: null, sameTopicRunCount: 0, updatedAt: now };
      }
      return {
         consecutiveLosses: Math.max(0, Number(parsed.consecutiveLosses) || 0),
         lastCategory: typeof parsed.lastCategory === "string" ? parsed.lastCategory : null,
         sameTopicRunCount: Math.max(0, Number(parsed.sameTopicRunCount) || 0),
         updatedAt: Number(parsed.updatedAt) || now,
      };
   } catch {
      return { consecutiveLosses: 0, lastCategory: null, sameTopicRunCount: 0, updatedAt: now };
   }
}

function saveSessionRhythm(rhythm: SessionRhythmState): void {
   try {
      safeLocalStorage.setItem(SESSION_RHYTHM_KEY, JSON.stringify(rhythm));
   } catch {
      /* non-fatal */
   }
}

function mergeRecentMatches(
   a: TopicRecentMatch[] = [],
   b: TopicRecentMatch[] = [],
): TopicRecentMatch[] {
   const byId = new Map<string, TopicRecentMatch>();
   for (const item of [...a, ...b]) {
      if (!item || !item.id) continue;
      const prev = byId.get(item.id);
      if (!prev || (item.ts || 0) >= (prev.ts || 0)) {
         byId.set(item.id, item);
      }
   }
   return Array.from(byId.values())
      .sort((x, y) => (y.ts || 0) - (x.ts || 0))
      .slice(0, MAX_RECENT_MATCHES_PER_TOPIC);
}

function mergeNudgeState(
   local: NudgeFeedbackState = {},
   cloud: NudgeFeedbackState = {},
): NudgeFeedbackState {
   const cooldowns: Record<string, number> = {
      ...(local.cooldown_by_category || {}),
   };
   for (const [cat, ts] of Object.entries(cloud.cooldown_by_category || {})) {
      const prev = cooldowns[cat] || 0;
      cooldowns[cat] = Math.max(prev, Number(ts) || 0);
   }
   const lastShownAt = Math.max(local.last_shown_at || 0, cloud.last_shown_at || 0) || undefined;
   const lastAcceptedAt =
      Math.max(local.last_accepted_at || 0, cloud.last_accepted_at || 0) || undefined;
   const lastDismissedAt =
      Math.max(local.last_dismissed_at || 0, cloud.last_dismissed_at || 0) || undefined;

   const pickLastCategory =
      (cloud.last_shown_at || 0) >= (local.last_shown_at || 0)
         ? cloud.last_category ?? local.last_category
         : local.last_category ?? cloud.last_category;

   return {
      last_shown_at: lastShownAt,
      last_accepted_at: lastAcceptedAt,
      last_dismissed_at: lastDismissedAt,
      last_category: pickLastCategory,
      total_shown: Math.max(local.total_shown || 0, cloud.total_shown || 0),
      total_accepted: Math.max(local.total_accepted || 0, cloud.total_accepted || 0),
      total_dismissed: Math.max(local.total_dismissed || 0, cloud.total_dismissed || 0),
      cooldown_by_category: cooldowns,
   };
}

/**
 * Reconciles cloud-backed topic progress & play habits into local cache for instant offline/sync reads.
 */
export function syncAffinityFromCloud(
   topicProgressMap: Record<string, TopicCategoryProgress>,
   cloudPlayHabits?: PlayHabitsState | null,
): LocalTopicAffinityStore {
   const store = loadLocalTopicAffinityStore();

   for (const [cat, prog] of Object.entries(topicProgressMap || {})) {
      if (!cat) continue;
      const existing = store.topics[cat];
      const cloudRecent = Array.isArray(prog.recent_matches) ? prog.recent_matches : [];
      const cloudLastPlayed = prog.last_played_at ? Date.parse(prog.last_played_at) : 0;
      const safeCloudLast = Number.isFinite(cloudLastPlayed) ? cloudLastPlayed : 0;

      store.topics[cat] = {
         totalQuestions: Math.max(existing?.totalQuestions || 0, Number(prog.total_questions) || 0),
         correctQuestions: Math.max(
            existing?.correctQuestions || 0,
            Number(prog.correct_questions) || 0,
         ),
         totalCorrectTimeMs: Math.max(
            existing?.totalCorrectTimeMs || 0,
            Number(prog.total_correct_time_ms) || 0,
         ),
         recentMatches: mergeRecentMatches(existing?.recentMatches, cloudRecent),
         lastPlayedAt: Math.max(existing?.lastPlayedAt || 0, safeCloudLast),
      };
   }

   if (cloudPlayHabits) {
      const cloudSeq = Array.isArray(cloudPlayHabits.recent_sequence)
         ? cloudPlayHabits.recent_sequence
         : [];
      const localSeq = store.playHabits.recent_sequence || [];
      // Prefer whichever sequence has more recent history; if cloud has entries and local is shorter, adopt cloud
      const mergedSeq =
         cloudSeq.length >= localSeq.length ? cloudSeq.slice(-MAX_RECENT_SEQUENCE) : localSeq.slice(-MAX_RECENT_SEQUENCE);

      store.playHabits = {
         recent_sequence: mergedSeq,
         nudge_state: mergeNudgeState(store.playHabits.nudge_state, cloudPlayHabits.nudge_state),
      };
   }

   saveLocalTopicAffinityStore(store);
   return store;
}

/**
 * Hydrates per-topic accuracy/speed from already-fetched completed match history rows
 * (acts as a day-1 fallback even before a cloud migration is applied).
 */
export function hydrateAffinityFromHistory(
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   matches: any[],
   userId: string | null | undefined,
): LocalTopicAffinityStore {
   const store = loadLocalTopicAffinityStore();
   if (!userId || !Array.isArray(matches) || matches.length === 0) return store;

   let dirty = false;
   const sortedAsc = [...matches].sort((a, b) => {
      const ta = Date.parse(a?.completed_at || a?.created_at || "") || 0;
      const tb = Date.parse(b?.completed_at || b?.created_at || "") || 0;
      return ta - tb;
   });

   for (const m of sortedAsc) {
      if (!m?.id || !m?.category) continue;
      const isP1 = m.player1_id === userId;
      const isP2 = m.player2_id === userId;
      if (!isP1 && !isP2) continue;

      const answers = isP1 ? m.p1_answers : m.p2_answers;
      if (!Array.isArray(answers) || answers.length === 0) continue;

      const cat = String(m.category);
      const existing = store.topics[cat] || {
         totalQuestions: 0,
         correctQuestions: 0,
         totalCorrectTimeMs: 0,
         recentMatches: [],
         lastPlayedAt: 0,
      };

      if (existing.recentMatches.some((rm) => rm.id === String(m.id))) continue;

      const totalQ = answers.length;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const correctAns = answers.filter((a: any) => Boolean(a?.correct));
      const correctQ = correctAns.length;
      const timeMs = correctAns.reduce(
         // eslint-disable-next-line @typescript-eslint/no-explicit-any
         (sum: number, a: any) => sum + Math.max(0, Math.round((Number(a?.time_taken) || 0) * 1000)),
         0,
      );
      const myScore = isP1 ? Number(m.p1_score) || 0 : Number(m.p2_score) || 0;
      const oppScore = isP1 ? Number(m.p2_score) || 0 : Number(m.p1_score) || 0;
      const outcome: "win" | "loss" | "tie" =
         myScore > oppScore ? "win" : myScore < oppScore ? "loss" : "tie";
      const ts = Date.parse(m.completed_at || m.created_at || "") || Date.now();

      existing.totalQuestions += totalQ;
      existing.correctQuestions += correctQ;
      existing.totalCorrectTimeMs += timeMs;
      existing.lastPlayedAt = Math.max(existing.lastPlayedAt, ts);
      existing.recentMatches = mergeRecentMatches(existing.recentMatches, [
         {
            id: String(m.id),
            ts,
            totalQ,
            correctQ,
            avgCorrectTimeSec: correctQ > 0 ? Number((timeMs / correctQ / 1000).toFixed(2)) : null,
            outcome,
            perfect: totalQ >= 7 && correctQ === totalQ,
         },
      ]);
      store.topics[cat] = existing;

      if (store.playHabits.recent_sequence.length < MAX_RECENT_SEQUENCE) {
         store.playHabits.recent_sequence = [
            ...store.playHabits.recent_sequence,
            cat,
         ].slice(-MAX_RECENT_SEQUENCE);
      }
      dirty = true;
   }

   if (dirty) saveLocalTopicAffinityStore(store);
   return store;
}

export interface RecordTopicMatchAffinityParams {
   userId?: string | null;
   matchId: string;
   category: string;
   answers: Array<{ correct?: boolean; time_taken?: number }>;
   outcome: "win" | "loss" | "tie";
   now?: number;
}

/**
 * Records a completed match's per-question accuracy, speed, and session rhythm locally
 * and asynchronously syncs it to Supabase cloud via `record_wordup_topic_affinity`.
 */
export function recordTopicMatchAffinity(params: RecordTopicMatchAffinityParams): void {
   const { userId, matchId, category, answers, outcome, now = Date.now() } = params;
   if (!category || !Array.isArray(answers) || answers.length === 0) return;

   const cleanMatchId = String(matchId || `${category}-${now}`);
   const store = loadLocalTopicAffinityStore();
   const existing: LocalTopicPerfEntry = store.topics[category] || {
      totalQuestions: 0,
      correctQuestions: 0,
      totalCorrectTimeMs: 0,
      recentMatches: [],
      lastPlayedAt: 0,
   };

   // Idempotent per matchId
   if (existing.recentMatches.some((m) => m.id === cleanMatchId)) {
      return;
   }

   const totalQ = answers.length;
   const correctAnswers = answers.filter((a) => Boolean(a?.correct));
   const correctQ = correctAnswers.length;
   const totalCorrectTimeMs = correctAnswers.reduce(
      (sum, a) => sum + Math.max(0, Math.round((Number(a?.time_taken) || 0) * 1000)),
      0,
   );
   const avgCorrectTimeSec =
      correctQ > 0 ? Number((totalCorrectTimeMs / correctQ / 1000).toFixed(2)) : null;
   const perfect = totalQ >= 7 && correctQ === totalQ;

   existing.totalQuestions += totalQ;
   existing.correctQuestions += correctQ;
   existing.totalCorrectTimeMs += totalCorrectTimeMs;
   existing.lastPlayedAt = Math.max(existing.lastPlayedAt, now);
   existing.recentMatches = mergeRecentMatches(existing.recentMatches, [
      {
         id: cleanMatchId,
         ts: now,
         totalQ,
         correctQ,
         avgCorrectTimeSec,
         outcome,
         perfect,
      },
   ]);
   store.topics[category] = existing;

   store.playHabits.recent_sequence = [
      ...(store.playHabits.recent_sequence || []),
      category,
   ].slice(-MAX_RECENT_SEQUENCE);

   saveLocalTopicAffinityStore(store);

   // Update short-term session rhythm for adaptive Game Over nudges
   const rhythm = loadSessionRhythm(now);
   saveSessionRhythm({
      consecutiveLosses: outcome === "loss" ? rhythm.consecutiveLosses + 1 : 0,
      lastCategory: category,
      sameTopicRunCount: rhythm.lastCategory === category ? rhythm.sameTopicRunCount + 1 : 1,
      updatedAt: now,
   });

   // Cloud sync (fire-and-forget for authenticated UUID users)
   if (userId && UUID_REGEX.test(userId)) {
      void Promise.resolve(
         supabase.rpc("record_wordup_topic_affinity", {
            p_user_id: userId,
            p_match_id: cleanMatchId,
            p_category: category,
            p_total_questions: totalQ,
            p_correct_questions: correctQ,
            p_total_correct_time_ms: totalCorrectTimeMs,
            p_outcome: outcome,
            p_perfect: perfect,
         }),
      ).catch(() => {
         /* best-effort cloud sync; local cache already updated */
      });
   }

   // Report WordUp completion into the platform-wide Variant Pulse engagement engine
   void import("../../lib/engagement/engine")
      .then(({ engagementEngine }) => {
         engagementEngine.trackGameCompleted("wordup", { won: outcome === "win" });
      })
      .catch(() => {
         /* non-fatal */
      });
}

/**
 * Records nudge lifecycle feedback locally and syncs cooldowns to Supabase cloud.
 */
export function recordNudgeFeedback(
   categoryId: string,
   action: "shown" | "accepted" | "dismissed",
   userId?: string | null,
   now: number = Date.now(),
): void {
   if (!categoryId) return;
   const store = loadLocalTopicAffinityStore();
   const nudge = { ...(store.playHabits.nudge_state || {}) };
   const cooldowns = { ...(nudge.cooldown_by_category || {}) };

   if (action === "shown") {
      nudge.last_shown_at = now;
      nudge.last_category = categoryId;
      nudge.total_shown = (nudge.total_shown || 0) + 1;
   } else if (action === "accepted") {
      nudge.last_accepted_at = now;
      nudge.last_category = categoryId;
      nudge.total_accepted = (nudge.total_accepted || 0) + 1;
   } else if (action === "dismissed") {
      nudge.last_dismissed_at = now;
      nudge.last_category = categoryId;
      nudge.total_dismissed = (nudge.total_dismissed || 0) + 1;
      cooldowns[categoryId] = now + CATEGORY_DISMISS_COOLDOWN_MS;
      nudge.cooldown_by_category = cooldowns;
   }

   store.playHabits.nudge_state = nudge;
   saveLocalTopicAffinityStore(store);

   if (userId && UUID_REGEX.test(userId)) {
      void Promise.resolve(
         supabase.rpc("save_wordup_nudge_feedback", {
            p_user_id: userId,
            p_category: categoryId,
            p_action: action,
         }),
      ).catch(() => {
         /* best-effort cloud sync */
      });
   }

   // Synchronize WordUp lobby nudge outcomes with global engagement bandit & anti-fatigue state
   void import("../../lib/engagement/engine")
      .then(({ engagementEngine }) => {
         if (action === "shown") {
            engagementEngine.recordArmImpression("wordup_topic_blitz", "active_popup");
         } else if (action === "accepted") {
            engagementEngine.recordArmClick("wordup_topic_blitz", "wordup", "active_popup");
         } else if (action === "dismissed") {
            engagementEngine.recordArmDismiss("wordup_topic_blitz", "active_popup");
         }
      })
      .catch(() => {
         /* non-fatal */
      });
}

/**
 * Classifies player habits silently from recent play sequence & topic click concentration:
 * - Specialist (E < 0.35): repeatedly grinds 1-2 favorite topics
 * - Balanced (0.35 <= E <= 0.68): rotates across 3-5 comfort topics
 * - Explorer (E > 0.68): hops frequently across diverse topics
 */
export function computePlayHabitProfile(
   recentSequence: string[] = [],
   clickData: Record<string, TopicClickData> = {},
): PlayHabitProfile {
   const validSeq = recentSequence.filter((c) => VALID_CATEGORY_IDS.has(c));

   // Build category counts from recent play sequence (or fall back to click counts if sequence is tiny)
   const counts = new Map<string, number>();
   if (validSeq.length >= 3) {
      for (const cat of validSeq) {
         counts.set(cat, (counts.get(cat) || 0) + 1);
      }
   } else {
      for (const [cat, info] of Object.entries(clickData)) {
         if (VALID_CATEGORY_IDS.has(cat) && info?.count > 0) {
            counts.set(cat, (counts.get(cat) || 0) + info.count);
         }
      }
      for (const cat of validSeq) {
         counts.set(cat, (counts.get(cat) || 0) + 1);
      }
   }

   const total = Array.from(counts.values()).reduce((s, c) => s + c, 0);
   const dominantCategories = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([cat]) => cat);

   // Current consecutive same-topic run from the tail of recentSequence
   let currentRunCategory: string | null = null;
   let currentRunLength = 0;
   if (validSeq.length > 0) {
      currentRunCategory = validSeq[validSeq.length - 1];
      for (let i = validSeq.length - 1; i >= 0; i--) {
         if (validSeq[i] === currentRunCategory) currentRunLength++;
         else break;
      }
   }

   if (total < 3) {
      return {
         archetype: "balanced",
         explorationIndex: 0.5,
         sampleSize: total,
         currentRunCategory,
         currentRunLength,
         dominantCategories,
      };
   }

   // Normalized Shannon entropy H_norm in [0, 1]
   let entropy = 0;
   for (const count of counts.values()) {
      const p = count / total;
      if (p > 0) entropy -= p * Math.log(p);
   }
   const maxEntropy = Math.log(Math.min(total, 8));
   const hNorm = maxEntropy > 0 ? clamp(entropy / maxEntropy, 0, 1) : 0;

   // Consecutive switch rate across sequence
   let switchRate = hNorm;
   if (validSeq.length >= 2) {
      let switches = 0;
      for (let i = 1; i < validSeq.length; i++) {
         if (validSeq[i] !== validSeq[i - 1]) switches++;
      }
      switchRate = switches / (validSeq.length - 1);
   }

   const explorationIndex = Number(clamp(0.65 * hNorm + 0.35 * switchRate, 0, 1).toFixed(3));
   const archetype: PlayerHabitArchetype =
      explorationIndex < 0.35
         ? "specialist"
         : explorationIndex > 0.68
           ? "explorer"
           : "balanced";

   return {
      archetype,
      explorationIndex,
      sampleSize: total,
      currentRunCategory,
      currentRunLength,
      dominantCategories,
   };
}

/**
 * Computes composite hidden feel-good strength scores across all 20 categories,
 * plus inferred affinity scores for unplayed/lightly-played adjacent topics.
 */
export function computeTopicStrengthScores(
   topicProgressMap: Record<string, TopicCategoryProgress> = {},
   localStore: LocalTopicAffinityStore = loadLocalTopicAffinityStore(),
): Record<string, TopicStrengthScore> {
   const results: Record<string, TopicStrengthScore> = {};

   for (const cat of CATEGORIES) {
      const id = cat.id;
      const prog = topicProgressMap[id];
      const local = localStore.topics[id];

      const gamesPlayed = Math.max(
         Number(prog?.games_played) || 0,
         local?.recentMatches?.length || 0,
      );
      const gamesWon = Number(prog?.games_won) || 0;
      const gamesTied = Number(prog?.games_tied) || 0;
      const streak = Number(prog?.current_win_streak) || 0;
      const rating = Number(prog?.rating) || 1000;
      const monthlyRank = prog?.monthly_rank ?? null;

      const totalQ = Math.max(Number(prog?.total_questions) || 0, local?.totalQuestions || 0);
      const correctQ = Math.max(Number(prog?.correct_questions) || 0, local?.correctQuestions || 0);
      const totalCorrectTimeMs = Math.max(
         Number(prog?.total_correct_time_ms) || 0,
         local?.totalCorrectTimeMs || 0,
      );
      const recentMatches = mergeRecentMatches(local?.recentMatches, prog?.recent_matches);

      const cloudLastPlayed = prog?.last_played_at ? Date.parse(prog.last_played_at) : 0;
      const lastPlayedAt = Math.max(
         local?.lastPlayedAt || 0,
         Number.isFinite(cloudLastPlayed) ? cloudLastPlayed : 0,
         recentMatches[0]?.ts || 0,
      );

      // 1. Bayesian-smoothed accuracy + exponentially decayed recent form
      const rawAccuracy = totalQ > 0 ? correctQ / totalQ : null;
      const smoothAccuracy = (correctQ + 5.5) / (totalQ + 10);

      let blendedAccuracy = smoothAccuracy;
      if (recentMatches.length >= 2) {
         let wSum = 0;
         let accSum = 0;
         const windowMatches = recentMatches.slice(0, 8);
         windowMatches.forEach((rm, idx) => {
            if (rm.totalQ <= 0) return;
            const w = Math.pow(0.82, idx);
            wSum += w;
            accSum += w * (rm.correctQ / rm.totalQ);
         });
         if (wSum > 0) {
            blendedAccuracy = 0.6 * smoothAccuracy + 0.4 * (accSum / wSum);
         }
      }

      // 2. Bayesian-smoothed win rate
      const smoothedWinRate = (gamesWon + 0.5 * gamesTied + 1.5) / (gamesPlayed + 3);

      // 3. Speed / effortless confidence score (faster correct answers = higher flow)
      const avgCorrectSec = correctQ > 0 ? totalCorrectTimeMs / correctQ / 1000 : 4.2;
      const speedScore = clamp(1 - (avgCorrectSec - 1.5) / 6.5, 0, 1);

      // 4. Hidden MMR, streak & podium momentum
      const mmrNorm = clamp((rating - 950) / 550, 0, 1);
      const streakNorm = Math.min(streak, 5) / 5;
      const podiumNorm = monthlyRank !== null && monthlyRank <= 10 ? 1 : 0;
      const momentumScore = 0.5 * mmrNorm + 0.3 * streakNorm + 0.2 * podiumNorm;

      const composite =
         gamesPlayed > 0 || totalQ > 0
            ? Number(
                 (
                    100 *
                    (0.4 * blendedAccuracy +
                       0.3 * smoothedWinRate +
                       0.15 * speedScore +
                       0.15 * momentumScore)
                 ).toFixed(2),
              )
            : 0;

      const qualified =
         (gamesPlayed >= 1 && rawAccuracy !== null && rawAccuracy >= 0.7) ||
         (gamesPlayed >= 2 && composite >= 58);

      results[id] = {
         category: id,
         score: composite,
         inferredScore: 0,
         qualified,
         gamesPlayed,
         rawAccuracy,
         smoothedAccuracy: Number(blendedAccuracy.toFixed(3)),
         smoothedWinRate: Number(smoothedWinRate.toFixed(3)),
         speedScore: Number(speedScore.toFixed(3)),
         momentumScore: Number(momentumScore.toFixed(3)),
         lastPlayedAt,
         isAdjacent: false,
      };
   }

   // Pass 2: Infer affinity scores for unplayed / lightly-played topics from proven strong topics
   const strongTopics = Object.values(results).filter((r) => r.qualified);
   for (const entry of Object.values(results)) {
      if (entry.gamesPlayed >= 2) continue;
      let bestInferred = 0;
      for (const strong of strongTopics) {
         if (strong.category === entry.category) continue;
         const weight = TOPIC_AFFINITY_MAP[strong.category]?.[entry.category] ?? 0;
         if (weight > 0) {
            bestInferred = Math.max(bestInferred, strong.score * weight);
         }
      }
      entry.inferredScore = Number(bestInferred.toFixed(2));
      entry.isAdjacent = entry.inferredScore >= 45;
   }

   return results;
}

const LOBBY_PROMPT_TEMPLATES = [
   (name: string) => `Quick round of ${name}?`,
   (name: string) => `Up for ${name}?`,
   (name: string) => `Ready for ${name}?`,
   (name: string) => `Jump into ${name}?`,
];

const GAMEOVER_PROMPT_TEMPLATES = [
   (name: string) => `Try ${name}`,
   (name: string) => `Play ${name}`,
   (name: string) => `Switch to ${name}`,
];

function deterministicIndex(seedStr: string, len: number): number {
   let h = 0;
   for (let i = 0; i < seedStr.length; i++) {
      h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
   }
   return len > 0 ? h % len : 0;
}

function isCategoryOnCooldown(
   catId: string,
   nudgeState: NudgeFeedbackState | undefined,
   now: number,
): boolean {
   const until = nudgeState?.cooldown_by_category?.[catId] ?? 0;
   return until > now;
}

function computeNearLevelUpBoost(prog?: TopicCategoryProgress): number {
   if (!prog || prog.xp <= 0) return 0;
   const lp = getLevelProgressFromXp(prog.xp);
   const remaining = lp.xpNeededForNextLevel - lp.xpIntoLevel;
   return remaining > 0 && remaining <= 300 ? 5 : 0;
}

function computeComebackBoost(lastPlayedAt: number, now: number): number {
   if (!lastPlayedAt) return 0;
   const hoursSince = (now - lastPlayedAt) / 3600000;
   if (hoursSince >= 24) return 6;
   if (hoursSince >= 12) return 3;
   return 0;
}

export interface PickLobbyNudgeParams {
   topicProgressMap?: Record<string, TopicCategoryProgress>;
   playHabits?: PlayHabitsState | null;
   localStore?: LocalTopicAffinityStore;
   clickData?: Record<string, TopicClickData>;
   now?: number;
   ignoreCooldown?: boolean;
}

/**
 * Picks at most one subtle, feel-good topic suggestion for the WordUp Home Lobby mini-popup.
 * Respects player habit archetype, dismiss cooldowns, and self-tuning engagement pacing.
 * Never reveals any scoring or "why" rationale in its copy.
 */
export function pickLobbyNudge(params: PickLobbyNudgeParams): TopicNudgeSuggestion | null {
   const {
      topicProgressMap = {},
      playHabits,
      localStore = loadLocalTopicAffinityStore(),
      clickData = loadClickData(),
      now = Date.now(),
      ignoreCooldown = false,
   } = params;

   const mergedNudge = mergeNudgeState(localStore.playHabits.nudge_state, playHabits?.nudge_state);
   const seq =
      (playHabits?.recent_sequence?.length || 0) >= (localStore.playHabits.recent_sequence?.length || 0)
         ? playHabits?.recent_sequence || []
         : localStore.playHabits.recent_sequence || [];

   const scores = computeTopicStrengthScores(topicProgressMap, localStore);
   const strongList = Object.values(scores).filter((s) => s.qualified);
   const adjacentList = Object.values(scores).filter((s) => s.isAdjacent && !s.qualified);

   // Do not show personalized popups to brand-new cold users before we have real signal
   if (strongList.length === 0) return null;

   const habit = computePlayHabitProfile(seq, clickData);

   // Cooldown & self-tuning anti-spam gate
   if (!ignoreCooldown) {
      const lastShown = mergedNudge.last_shown_at || 0;
      const lastDismissed = mergedNudge.last_dismissed_at || 0;
      const totalShown = mergedNudge.total_shown || 0;
      const totalAccepted = mergedNudge.total_accepted || 0;

      // Specialists get a gentler cadence (1.75x longer cooldown)
      let requiredCooldown =
         lastDismissed >= lastShown && lastDismissed > 0
            ? DISMISS_GLOBAL_COOLDOWN_MS
            : BASE_LOBBY_COOLDOWN_MS;

      if (habit.archetype === "specialist") {
         requiredCooldown = Math.round(requiredCooldown * 1.75);
      }

      // Self-tuning: if user rarely taps popups, quietly stretch cooldown
      if (totalShown >= 5 && totalAccepted / totalShown < 0.12) {
         requiredCooldown = Math.max(requiredCooldown, 20 * 60 * 1000);
      }

      if (lastShown > 0 && now - lastShown < requiredCooldown) {
         return null;
      }
   }

   const lastSuggested = mergedNudge.last_category || null;
   const recentTail = seq.length > 0 ? seq[seq.length - 1] : null;

   type Candidate = { categoryId: string; rankScore: number; kind: "comfort" | "adjacent" };
   const candidates: Candidate[] = [];

   for (const s of strongList) {
      if (isCategoryOnCooldown(s.category, mergedNudge, now)) continue;
      let rankScore = s.score;
      rankScore += computeComebackBoost(s.lastPlayedAt, now);
      rankScore += computeNearLevelUpBoost(topicProgressMap[s.category]);

      // Habit-driven weighting
      if (habit.archetype === "specialist") {
         rankScore += 10; // Specialists love returning to their proven favorites
      } else if (habit.archetype === "explorer") {
         // Explorers prefer forgotten gems over what they literally just played
         if (s.category === recentTail) rankScore -= 14;
      }

      if (s.category === lastSuggested && strongList.length + adjacentList.length > 1) {
         rankScore -= 10;
      }

      candidates.push({ categoryId: s.category, rankScore, kind: "comfort" });
   }

   for (const a of adjacentList) {
      if (isCategoryOnCooldown(a.category, mergedNudge, now)) continue;

      // Specialists only accept very high-overlap adjacent suggestions (affinity >= 0.80)
      if (habit.archetype === "specialist") {
         const maxWeight = strongList.reduce(
            (mx, st) => Math.max(mx, TOPIC_AFFINITY_MAP[st.category]?.[a.category] ?? 0),
            0,
         );
         if (maxWeight < 0.8) continue;
      }

      let rankScore = a.inferredScore;
      if (habit.archetype === "explorer") {
         rankScore += 18; // Explorers love fresh arenas where they'll still shine
      } else if (habit.archetype === "balanced") {
         rankScore += 4;
      } else {
         rankScore -= 8;
      }

      if (a.category === lastSuggested) rankScore -= 10;
      candidates.push({ categoryId: a.category, rankScore, kind: "adjacent" });
   }

   if (candidates.length === 0) return null;
   candidates.sort((x, y) => y.rankScore - x.rankScore);

   const picked = candidates[0];
   const catObj = CATEGORIES.find((c) => c.id === picked.categoryId);
   if (!catObj) return null;

   const dayBucket = Math.floor(now / (6 * 3600 * 1000));
   const tmpl = LOBBY_PROMPT_TEMPLATES[deterministicIndex(`${picked.categoryId}-${dayBucket}`, LOBBY_PROMPT_TEMPLATES.length)];

   return {
      categoryId: catObj.id,
      categoryName: catObj.name,
      promptText: tmpl(catObj.name),
      ctaText: "Play",
      _kind: picked.kind,
      _score: Number(picked.rankScore.toFixed(2)),
   };
}

export interface PickGameOverNudgeParams {
   currentCategory: string;
   outcome: "win" | "loss" | "tie";
   scoreDiff?: number;
   topicProgressMap?: Record<string, TopicCategoryProgress>;
   playHabits?: PlayHabitsState | null;
   localStore?: LocalTopicAffinityStore;
   sessionRhythm?: SessionRhythmState;
   clickData?: Record<string, TopicClickData>;
   now?: number;
}

/**
 * Picks an optional subtle 1-click quick-switch topic for GameOverView.
 * Plays to the user's hidden psychology:
 * - Specialists are left in flow on wins and only gently nudged after 2+ losses or a heavy defeat.
 * - Balanced players get a subtle feel-good bounce-back after a defeat or after 3+ rounds in one topic.
 * - Explorers get a fresh high-confidence option after a defeat or after 2+ rounds in the same topic.
 */
export function pickGameOverNudge(params: PickGameOverNudgeParams): TopicNudgeSuggestion | null {
   const {
      currentCategory,
      outcome,
      scoreDiff = 0,
      topicProgressMap = {},
      playHabits,
      localStore = loadLocalTopicAffinityStore(),
      sessionRhythm = loadSessionRhythm(params.now),
      clickData = loadClickData(),
      now = Date.now(),
   } = params;

   const mergedNudge = mergeNudgeState(localStore.playHabits.nudge_state, playHabits?.nudge_state);
   const seq =
      (playHabits?.recent_sequence?.length || 0) >= (localStore.playHabits.recent_sequence?.length || 0)
         ? playHabits?.recent_sequence || []
         : localStore.playHabits.recent_sequence || [];

   const habit = computePlayHabitProfile(seq, clickData);
   // Use current-session run count (45m window) rather than lifetime sequence tail so specialists aren't falsely fatigued on game 1
   const sameRun =
      sessionRhythm.lastCategory === currentCategory ? sessionRhythm.sameTopicRunCount : 0;

   // Decide whether to show a subtle switch option at all based on habit archetype & outcome
   const isHeavyDefeat = outcome === "loss" && Math.abs(scoreDiff) >= 35;
   const shouldShow =
      habit.archetype === "specialist"
         ? (outcome === "loss" && (sessionRhythm.consecutiveLosses >= 2 || isHeavyDefeat)) ||
           sameRun >= 5
         : habit.archetype === "balanced"
           ? outcome === "loss" || sameRun >= 3
           : outcome === "loss" || sameRun >= 2;

   if (!shouldShow) return null;

   const scores = computeTopicStrengthScores(topicProgressMap, localStore);
   const strongList = Object.values(scores).filter(
      (s) => s.qualified && s.category !== currentCategory,
   );
   const adjacentList = Object.values(scores).filter(
      (s) => s.isAdjacent && !s.qualified && s.category !== currentCategory,
   );

   type Candidate = { categoryId: string; rankScore: number; kind: "comfort" | "adjacent" };
   const candidates: Candidate[] = [];

   for (const s of strongList) {
      if (isCategoryOnCooldown(s.category, mergedNudge, now)) continue;
      let rankScore = s.score + computeNearLevelUpBoost(topicProgressMap[s.category]);
      // After a defeat, favor proven high-accuracy comfort topics for a guaranteed feel-good rebound
      if (outcome === "loss") rankScore += 12;
      candidates.push({ categoryId: s.category, rankScore, kind: "comfort" });
   }

   for (const a of adjacentList) {
      if (isCategoryOnCooldown(a.category, mergedNudge, now)) continue;
      if (habit.archetype === "specialist") {
         const maxWeight = Math.max(
            TOPIC_AFFINITY_MAP[currentCategory]?.[a.category] ?? 0,
            ...strongList.map((st) => TOPIC_AFFINITY_MAP[st.category]?.[a.category] ?? 0),
         );
         if (maxWeight < 0.8) continue;
      }
      let rankScore = a.inferredScore;
      if (habit.archetype === "explorer") rankScore += 16;
      candidates.push({ categoryId: a.category, rankScore, kind: "adjacent" });
   }

   if (candidates.length === 0) return null;
   candidates.sort((x, y) => y.rankScore - x.rankScore);

   const picked = candidates[0];
   const catObj = CATEGORIES.find((c) => c.id === picked.categoryId);
   if (!catObj) return null;

   const tmpl =
      GAMEOVER_PROMPT_TEMPLATES[
         deterministicIndex(`${picked.categoryId}-${currentCategory}`, GAMEOVER_PROMPT_TEMPLATES.length)
      ];

   return {
      categoryId: catObj.id,
      categoryName: catObj.name,
      promptText: tmpl(catObj.name),
      ctaText: `Play ${catObj.name}`,
      _kind: picked.kind,
      _score: Number(picked.rankScore.toFixed(2)),
   };
}

/**
 * Picks a single quiet "Up next" adjacent/strong topic for TopicDetailsView (1-click play).
 */
export function pickTopicDetailsNudge(params: {
   currentCategory: string;
   topicProgressMap?: Record<string, TopicCategoryProgress>;
   localStore?: LocalTopicAffinityStore;
}): TopicNudgeSuggestion | null {
   const {
      currentCategory,
      topicProgressMap = {},
      localStore = loadLocalTopicAffinityStore(),
   } = params;

   const scores = computeTopicStrengthScores(topicProgressMap, localStore);
   const affinityEdges = TOPIC_AFFINITY_MAP[currentCategory] || {};

   let bestId: string | null = null;
   let bestRank = -1;
   let bestKind: "comfort" | "adjacent" = "adjacent";

   for (const [neighborId, weight] of Object.entries(affinityEdges)) {
      if (!VALID_CATEGORY_IDS.has(neighborId) || neighborId === currentCategory) continue;
      const entry = scores[neighborId];
      const base = entry?.qualified ? entry.score + 10 : Math.max(entry?.inferredScore || 0, weight * 65);
      const rank = base * (0.65 + 0.35 * weight);
      if (rank > bestRank) {
         bestRank = rank;
         bestId = neighborId;
         bestKind = entry?.qualified ? "comfort" : "adjacent";
      }
   }

   if (!bestId) return null;
   const catObj = CATEGORIES.find((c) => c.id === bestId);
   if (!catObj) return null;

   return {
      categoryId: catObj.id,
      categoryName: catObj.name,
      promptText: `Up next: ${catObj.name}`,
      ctaText: "Play",
      _kind: bestKind,
      _score: Number(bestRank.toFixed(2)),
   };
}
