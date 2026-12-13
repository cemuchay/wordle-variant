import { supabase } from "../../lib/supabaseClient";
import { safeLocalStorage } from "../../utils/storage";
import { formatQuestionTypeBadge, isEnglishQuestion } from "./questionDisplay";
import { isQuestionUuid, normalizeConceptKey, normalizePromptKey } from "./recentQuestions";

export interface ArchetypeSkillStat {
   attempts: number;
   correct: number;
   totalTimeMs: number;
}

export type EnglishSkillStatsMap = Record<string, ArchetypeSkillStat>;

export interface SavedEnglishRule {
   ruleKey: string;
   category: string;
   archetype: string;
   prompt: string;
   answer: string;
   explanation: string;
   savedAt: string;
}

export interface EnglishPillarSummary {
   id: "grammar_mechanics" | "usage_editing" | "vocab_spelling" | "expression_rhetoric";
   label: string;
   shortLabel: string;
   attempts: number;
   correct: number;
   accuracyPct: number | null;
   avgTimeSec: number | null;
   barClass: string;
   textClass: string;
}

export interface EnglishMasterySummary {
   pillars: EnglishPillarSummary[];
   totalAttempts: number;
   totalCorrect: number;
   overallAccuracyPct: number | null;
   weakestArchetype: {
      archetype: string;
      label: string;
      accuracyPct: number;
      attempts: number;
   } | null;
}

export const ENGLISH_SKILL_STATS_KEY = "wordup_english_skill_stats_v1";
export const ENGLISH_SAVED_RULES_KEY = "wordup_saved_rules_v1";
const RECORDED_MATCHES_KEY = "wordup_english_recorded_matches_v1";
const MAX_SAVED_RULES = 50;
const MAX_RECORDED_MATCHES = 80;

export const ENGLISH_PILLARS: ReadonlyArray<{
   id: EnglishPillarSummary["id"];
   label: string;
   shortLabel: string;
   archetypes: readonly string[];
   barClass: string;
   textClass: string;
}> = [
   {
      id: "grammar_mechanics",
      label: "Grammar & Mechanics",
      shortLabel: "Grammar",
      archetypes: [
         "english_grammar",
         "english_tense",
         "english_preposition",
         "english_word_class",
      ],
      barClass: "bg-emerald-400",
      textClass: "text-emerald-400",
   },
   {
      id: "usage_editing",
      label: "Usage & Editing",
      shortLabel: "Usage",
      archetypes: [
         "english_usage_trap",
         "english_spot_error",
         "english_punctuation",
         "english_sentence_craft",
      ],
      barClass: "bg-amber-400",
      textClass: "text-amber-400",
   },
   {
      id: "vocab_spelling",
      label: "Vocabulary & Word Power",
      shortLabel: "Vocab",
      archetypes: [
         "english_vocab",
         "english_roots",
         "english_spelling",
         "english_plural",
         "english_analogy",
      ],
      barClass: "bg-sky-400",
      textClass: "text-sky-400",
   },
   {
      id: "expression_rhetoric",
      label: "Expression & Rhetoric",
      shortLabel: "Rhetoric",
      archetypes: [
         "english_idiom",
         "english_literary",
         "english_etymology",
      ],
      barClass: "bg-violet-400",
      textClass: "text-violet-400",
   },
];

/** Thematic English Language rank title derived from topic ELO rating. */
export function getEnglishRankTitle(rating: number): string {
   if (rating >= 1700) return "Lexicographer";
   if (rating >= 1450) return "Rhetorician";
   if (rating >= 1200) return "Grammarian";
   if (rating >= 950) return "Wordsmith";
   if (rating >= 700) return "Scribe";
   return "Apprentice";
}

function getSignedInUserId(): Promise<string | null> {
   return supabase.auth
      .getSession()
      .then(({ data }) => {
         const id = data?.session?.user?.id;
         return isQuestionUuid(id) ? id : null;
      })
      .catch(() => null);
}

// ── Skill Stats Storage & Sync ────────────────────────────────────────────

export function loadLocalEnglishSkillStats(): EnglishSkillStatsMap {
   try {
      const raw = safeLocalStorage.getItem(ENGLISH_SKILL_STATS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return {};
      const clean: EnglishSkillStatsMap = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
         if (!k.startsWith("english_") || !v || typeof v !== "object") continue;
         const row = v as Record<string, unknown>;
         const attempts = Math.max(0, Number(row.attempts) || 0);
         const correct = Math.min(attempts, Math.max(0, Number(row.correct) || 0));
         const totalTimeMs = Math.max(0, Number(row.totalTimeMs) || 0);
         if (attempts > 0) {
            clean[k] = { attempts, correct, totalTimeMs };
         }
      }
      return clean;
   } catch {
      return {};
   }
}

function saveLocalEnglishSkillStats(stats: EnglishSkillStatsMap): void {
   try {
      safeLocalStorage.setItem(ENGLISH_SKILL_STATS_KEY, JSON.stringify(stats));
   } catch {
      /* ignore storage errors */
   }
}

function hasRecordedMatch(matchId: string): boolean {
   try {
      const raw = safeLocalStorage.getItem(RECORDED_MATCHES_KEY);
      const list = raw ? (JSON.parse(raw) as unknown[]) : [];
      return Array.isArray(list) && list.includes(matchId);
   } catch {
      return false;
   }
}

function markMatchRecorded(matchId: string): void {
   try {
      const raw = safeLocalStorage.getItem(RECORDED_MATCHES_KEY);
      const list = raw && Array.isArray(JSON.parse(raw)) ? (JSON.parse(raw) as string[]) : [];
      const next = [matchId, ...list.filter((id) => id !== matchId)].slice(0, MAX_RECORDED_MATCHES);
      safeLocalStorage.setItem(RECORDED_MATCHES_KEY, JSON.stringify(next));
   } catch {
      /* ignore */
   }
}

/**
 * Records a completed English match's per-archetype outcomes into localStorage immediately
 * and syncs incremental deltas to Supabase (`upsert_wordup_english_skill_stats`) for signed-in users.
 */
export function recordEnglishMatchPerformance(
   matchId: string | null | undefined,
   category: string | null | undefined,
   questions: Array<{ type?: string }> | null | undefined,
   myAnswers: Array<{ question_idx?: number; correct?: boolean; time_taken?: number }> | null | undefined,
): EnglishSkillStatsMap {
   const current = loadLocalEnglishSkillStats();
   if (!questions || questions.length === 0 || !myAnswers || myAnswers.length === 0) {
      return current;
   }
   const isEnglishCat =
      category === "english_language" ||
      category === "english_fundamentals" ||
      questions.some((q) => Boolean(q?.type && q.type.startsWith("english_")));
   if (!isEnglishCat) return current;

   const dedupKey = matchId ? String(matchId) : null;
   if (dedupKey && hasRecordedMatch(dedupKey)) {
      return current;
   }

   const deltas: Record<string, ArchetypeSkillStat> = {};

   questions.forEach((q, idx) => {
      const archetype =
         q?.type && q.type.startsWith("english_") ? q.type : "english_vocab";
      const ans =
         myAnswers.find((a) => a?.question_idx === idx) ?? myAnswers[idx];
      if (!ans) return;

      const isCorrect = Boolean(ans.correct);
      const timeSec =
         typeof ans.time_taken === "number" && Number.isFinite(ans.time_taken)
            ? Math.min(10, Math.max(0, ans.time_taken))
            : 0;
      const timeMs = Math.round(timeSec * 1000);

      if (!deltas[archetype]) {
         deltas[archetype] = { attempts: 0, correct: 0, totalTimeMs: 0 };
      }
      deltas[archetype].attempts += 1;
      if (isCorrect) deltas[archetype].correct += 1;
      deltas[archetype].totalTimeMs += timeMs;
   });

   const entries = Object.entries(deltas);
   if (entries.length === 0) return current;

   const updated: EnglishSkillStatsMap = { ...current };
   for (const [archetype, d] of entries) {
      const prev = updated[archetype] ?? { attempts: 0, correct: 0, totalTimeMs: 0 };
      updated[archetype] = {
         attempts: prev.attempts + d.attempts,
         correct: prev.correct + d.correct,
         totalTimeMs: prev.totalTimeMs + d.totalTimeMs,
      };
   }

   saveLocalEnglishSkillStats(updated);
   if (dedupKey) markMatchRecorded(dedupKey);

   // Fire-and-forget cross-device sync for authenticated users
   const rpcPayload = entries.map(([archetype, d]) => ({
      archetype,
      attempts: d.attempts,
      correct: d.correct,
      total_time_ms: d.totalTimeMs,
   }));

   void (async () => {
      try {
         const uid = await getSignedInUserId();
         if (!uid) return;
         await supabase.rpc("upsert_wordup_english_skill_stats", {
            p_deltas: rpcPayload,
         });
      } catch {
         /* non-critical background sync */
      }
   })();

   return updated;
}

/**
 * Fetches server-side English skill stats for an authenticated user and merges with localStorage.
 */
export async function syncEnglishSkillStatsFromServer(
   userId?: string | null,
): Promise<EnglishSkillStatsMap> {
   const local = loadLocalEnglishSkillStats();
   const uid = isQuestionUuid(userId) ? userId : await getSignedInUserId();
   if (!uid) return local;

   try {
      const { data, error } = await supabase
         .from("wordup_english_skill_stats")
         .select("archetype, attempts, correct, total_time_ms")
         .eq("user_id", uid);

      if (error || !Array.isArray(data)) return local;

      const merged: EnglishSkillStatsMap = { ...local };
      for (const row of data) {
         const key = typeof row.archetype === "string" ? row.archetype : "";
         if (!key.startsWith("english_")) continue;
         const remoteAttempts = Math.max(0, Number(row.attempts) || 0);
         const remoteCorrect = Math.min(remoteAttempts, Math.max(0, Number(row.correct) || 0));
         const remoteTimeMs = Math.max(0, Number(row.total_time_ms) || 0);

         const cur = merged[key];
         if (!cur || remoteAttempts >= cur.attempts) {
            merged[key] = {
               attempts: Math.max(remoteAttempts, cur?.attempts ?? 0),
               correct: Math.max(remoteCorrect, cur?.correct ?? 0),
               totalTimeMs: Math.max(remoteTimeMs, cur?.totalTimeMs ?? 0),
            };
         }
      }

      saveLocalEnglishSkillStats(merged);
      return merged;
   } catch {
      return local;
   }
}

/**
 * Identifies up to `maxCount` weakest English archetypes (<80% accuracy) for gentle solo/bot adaptive boosts.
 */
export function getWeakEnglishArchetypes(
   minAttempts = 2,
   maxCount = 3,
   statsInput?: EnglishSkillStatsMap,
): string[] {
   const stats = statsInput ?? loadLocalEnglishSkillStats();
   return Object.entries(stats)
      .filter(([, s]) => s.attempts >= minAttempts && s.correct / s.attempts < 0.8)
      .sort(([, a], [, b]) => {
         const accDiff = a.correct / a.attempts - b.correct / b.attempts;
         if (Math.abs(accDiff) > 0.02) return accDiff;
         return b.attempts - a.attempts;
      })
      .slice(0, maxCount)
      .map(([archetype]) => archetype);
}

/**
 * Summarizes per-archetype stats into the 4 English Mastery Pillars for TopicDetailsView.
 */
export function computeEnglishMasterySummary(
   statsInput?: EnglishSkillStatsMap,
): EnglishMasterySummary {
   const stats = statsInput ?? loadLocalEnglishSkillStats();
   let totalAttempts = 0;
   let totalCorrect = 0;

   const pillars: EnglishPillarSummary[] = ENGLISH_PILLARS.map((pillar) => {
      let attempts = 0;
      let correct = 0;
      let totalTimeMs = 0;

      for (const arch of pillar.archetypes) {
         const s = stats[arch];
         if (!s) continue;
         attempts += s.attempts;
         correct += s.correct;
         totalTimeMs += s.totalTimeMs;
      }

      totalAttempts += attempts;
      totalCorrect += correct;

      return {
         id: pillar.id,
         label: pillar.label,
         shortLabel: pillar.shortLabel,
         attempts,
         correct,
         accuracyPct: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
         avgTimeSec: attempts > 0 ? Number((totalTimeMs / attempts / 1000).toFixed(1)) : null,
         barClass: pillar.barClass,
         textClass: pillar.textClass,
      };
   });

   let weakestArchetype: EnglishMasterySummary["weakestArchetype"] = null;
   const weakCandidates = Object.entries(stats)
      .filter(([, s]) => s.attempts >= 2)
      .map(([archetype, s]) => ({
         archetype,
         label: formatQuestionTypeBadge(archetype),
         accuracyPct: Math.round((s.correct / s.attempts) * 100),
         attempts: s.attempts,
      }))
      .sort((a, b) => a.accuracyPct - b.accuracyPct || b.attempts - a.attempts);

   if (weakCandidates.length > 0 && weakCandidates[0].accuracyPct < 90) {
      weakestArchetype = weakCandidates[0];
   }

   return {
      pillars,
      totalAttempts,
      totalCorrect,
      overallAccuracyPct:
         totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
      weakestArchetype,
   };
}

/**
 * Computes a compact 4-pillar accuracy breakdown for a single completed English match.
 */
export function computeMatchDomainBreakdown(
   questions: Array<{ type?: string }> | null | undefined,
   myAnswers: Array<{ question_idx?: number; correct?: boolean }> | null | undefined,
): Array<{ id: string; label: string; correct: number; total: number; textClass: string }> {
   if (!questions || questions.length === 0) return [];
   const buckets = new Map<string, { correct: number; total: number }>();

   questions.forEach((q, idx) => {
      const type = q?.type || "";
      const pillar =
         ENGLISH_PILLARS.find((p) => p.archetypes.includes(type)) ?? ENGLISH_PILLARS[2];
      const ans = myAnswers?.find((a) => a?.question_idx === idx) ?? myAnswers?.[idx];
      const entry = buckets.get(pillar.id) ?? { correct: 0, total: 0 };
      entry.total += 1;
      if (ans?.correct) entry.correct += 1;
      buckets.set(pillar.id, entry);
   });

   return ENGLISH_PILLARS.filter((p) => buckets.has(p.id)).map((p) => {
      const b = buckets.get(p.id)!;
      return {
         id: p.id,
         label: p.shortLabel,
         correct: b.correct,
         total: b.total,
         textClass: p.textClass,
      };
   });
}

// ── Saved Rules / Mistake Notebook (Local + Supabase Sync) ───────────────

export function buildEnglishRuleKey(question: {
   conceptKey?: unknown;
   prompt?: unknown;
}): string {
   const ck = normalizeConceptKey(question.conceptKey);
   if (ck) return ck;
   const pk = normalizePromptKey(question.prompt);
   return pk ? pk.slice(0, 120) : `rule_${Date.now()}`;
}

export function loadLocalSavedRules(category?: string): SavedEnglishRule[] {
   try {
      const raw = safeLocalStorage.getItem(ENGLISH_SAVED_RULES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const valid = parsed.filter(
         (r): r is SavedEnglishRule =>
            Boolean(r) &&
            typeof r.ruleKey === "string" &&
            typeof r.prompt === "string" &&
            typeof r.answer === "string" &&
            typeof r.explanation === "string",
      );
      if (!category) return valid;
      return valid.filter((r) => !r.category || r.category === category);
   } catch {
      return [];
   }
}

function saveLocalSavedRules(rules: SavedEnglishRule[]): void {
   try {
      safeLocalStorage.setItem(
         ENGLISH_SAVED_RULES_KEY,
         JSON.stringify(rules.slice(0, MAX_SAVED_RULES)),
      );
   } catch {
      /* ignore */
   }
}

export function isRuleSavedLocally(ruleKey: string): boolean {
   return loadLocalSavedRules().some((r) => r.ruleKey === ruleKey);
}

/**
 * Toggles bookmark state for a question's rule in localStorage immediately
 * and syncs upsert/delete to `wordup_saved_rules` for signed-in users.
 */
export function toggleSavedEnglishRule(
   question: {
      type?: string;
      prompt: string;
      answer: string;
      explanation?: string;
      conceptKey?: string;
   },
   category = "english_language",
   userId?: string | null,
): { saved: boolean; rules: SavedEnglishRule[] } {
   const ruleKey = buildEnglishRuleKey(question);
   const existing = loadLocalSavedRules();
   const alreadySaved = existing.some((r) => r.ruleKey === ruleKey);

   if (alreadySaved) {
      const next = existing.filter((r) => r.ruleKey !== ruleKey);
      saveLocalSavedRules(next);
      void (async () => {
         try {
            const uid = isQuestionUuid(userId) ? userId : await getSignedInUserId();
            if (!uid) return;
            await supabase
               .from("wordup_saved_rules")
               .delete()
               .eq("user_id", uid)
               .eq("rule_key", ruleKey);
         } catch {
            /* non-critical */
         }
      })();
      return { saved: false, rules: next };
   }

   const newRule: SavedEnglishRule = {
      ruleKey,
      category: isEnglishQuestion(question, category) ? "english_language" : category,
      archetype: question.type || "english_grammar",
      prompt: question.prompt,
      answer: question.answer,
      explanation: question.explanation || `Correct answer: ${question.answer}.`,
      savedAt: new Date().toISOString(),
   };

   const next = [newRule, ...existing.filter((r) => r.ruleKey !== ruleKey)].slice(
      0,
      MAX_SAVED_RULES,
   );
   saveLocalSavedRules(next);

   void (async () => {
      try {
         const uid = isQuestionUuid(userId) ? userId : await getSignedInUserId();
         if (!uid) return;
         await supabase.from("wordup_saved_rules").upsert(
            {
               user_id: uid,
               category: newRule.category,
               rule_key: newRule.ruleKey,
               archetype: newRule.archetype,
               prompt: newRule.prompt,
               answer: newRule.answer,
               explanation: newRule.explanation,
               saved_at: newRule.savedAt,
            },
            { onConflict: "user_id,rule_key" },
         );
      } catch {
         /* non-critical */
      }
   })();

   return { saved: true, rules: next };
}

export function removeSavedEnglishRule(
   ruleKey: string,
   userId?: string | null,
): SavedEnglishRule[] {
   const existing = loadLocalSavedRules();
   const next = existing.filter((r) => r.ruleKey !== ruleKey);
   saveLocalSavedRules(next);

   void (async () => {
      try {
         const uid = isQuestionUuid(userId) ? userId : await getSignedInUserId();
         if (!uid) return;
         await supabase
            .from("wordup_saved_rules")
            .delete()
            .eq("user_id", uid)
            .eq("rule_key", ruleKey);
      } catch {
         /* non-critical */
      }
   })();

   return next;
}

/**
 * Fetches server-side saved rules for an authenticated user and merges with local rules.
 */
export async function syncSavedEnglishRulesFromServer(
   userId?: string | null,
   category = "english_language",
): Promise<SavedEnglishRule[]> {
   const local = loadLocalSavedRules();
   const uid = isQuestionUuid(userId) ? userId : await getSignedInUserId();
   if (!uid) return local.filter((r) => !category || r.category === category);

   try {
      const { data, error } = await supabase
         .from("wordup_saved_rules")
         .select("rule_key, category, archetype, prompt, answer, explanation, saved_at")
         .eq("user_id", uid)
         .eq("category", category)
         .order("saved_at", { ascending: false })
         .limit(MAX_SAVED_RULES);

      if (error || !Array.isArray(data)) {
         return local.filter((r) => !category || r.category === category);
      }

      const byKey = new Map<string, SavedEnglishRule>();
      for (const row of data) {
         if (typeof row.rule_key !== "string") continue;
         byKey.set(row.rule_key, {
            ruleKey: row.rule_key,
            category: row.category || category,
            archetype: row.archetype || "english_grammar",
            prompt: row.prompt || "",
            answer: row.answer || "",
            explanation: row.explanation || "",
            savedAt: row.saved_at || new Date().toISOString(),
         });
      }

      // Preserve any local-only rules and push them up to the server in the background
      const localOnlyToPush: SavedEnglishRule[] = [];
      for (const item of local) {
         if (!byKey.has(item.ruleKey)) {
            byKey.set(item.ruleKey, item);
            if (item.category === category) {
               localOnlyToPush.push(item);
            }
         }
      }

      const merged = Array.from(byKey.values())
         .sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime())
         .slice(0, MAX_SAVED_RULES);

      saveLocalSavedRules(merged);

      if (localOnlyToPush.length > 0) {
         void supabase
            .from("wordup_saved_rules")
            .upsert(
               localOnlyToPush.map((r) => ({
                  user_id: uid,
                  category: r.category,
                  rule_key: r.ruleKey,
                  archetype: r.archetype,
                  prompt: r.prompt,
                  answer: r.answer,
                  explanation: r.explanation,
                  saved_at: r.savedAt,
               })),
               { onConflict: "user_id,rule_key" },
            )
            .then(() => undefined, () => undefined);
      }

      return merged.filter((r) => !category || r.category === category);
   } catch {
      return local.filter((r) => !category || r.category === category);
   }
}
