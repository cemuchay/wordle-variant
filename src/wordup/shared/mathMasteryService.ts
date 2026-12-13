import { supabase } from "../../lib/supabaseClient";
import { safeLocalStorage } from "../../utils/storage";
import {
   formatQuestionTypeBadge,
   isAdvancedMathQuestion,
   isMathQuestion,
} from "./questionDisplay";
import { isQuestionUuid, normalizeConceptKey, normalizePromptKey } from "./recentQuestions";

export interface MathArchetypeStat {
   attempts: number;
   correct: number;
   totalTimeMs: number;
}

export type MathSkillStatsMap = Record<string, MathArchetypeStat>;

export interface SavedMathFormula {
   ruleKey: string;
   category: "maths" | "advanced_maths";
   archetype: string;
   prompt: string;
   answer: string;
   explanation: string;
   savedAt: string;
}

export interface MathPillarSummary {
   id: string;
   label: string;
   shortLabel: string;
   attempts: number;
   correct: number;
   accuracyPct: number | null;
   avgTimeSec: number | null;
   barClass: string;
   textClass: string;
}

export interface MathMasterySummary {
   pillars: MathPillarSummary[];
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

export const MATH_SKILL_STATS_KEY = "wordup_math_skill_stats_v1";
export const MATH_SAVED_FORMULAS_KEY = "wordup_math_saved_formulas_v1";
const MATH_RECORDED_MATCHES_KEY = "wordup_math_recorded_matches_v1";
const MAX_SAVED_FORMULAS = 60;
const MAX_RECORDED_MATCHES = 80;

export const BASIC_MATH_PILLARS: ReadonlyArray<{
   id: string;
   label: string;
   shortLabel: string;
   archetypes: readonly string[];
   barClass: string;
   textClass: string;
}> = [
   {
      id: "arithmetic_sense",
      label: "Arithmetic & Number Sense",
      shortLabel: "Arithmetic",
      archetypes: ["math_arithmetic", "math_calculation", "math_order_ops", "math_number_theory"],
      barClass: "bg-emerald-400",
      textClass: "text-emerald-400",
   },
   {
      id: "proportions_fractions",
      label: "Fractions & Proportions",
      shortLabel: "Fractions",
      archetypes: [
         "math_fractions",
         "math_fraction",
         "math_percentages",
         "math_percentage",
         "math_ratios",
         "math_ratio",
      ],
      barClass: "bg-amber-400",
      textClass: "text-amber-400",
   },
   {
      id: "algebra_patterns",
      label: "Algebra & Patterns",
      shortLabel: "Algebra",
      archetypes: ["math_algebra", "math_sequences", "math_sequence", "math_exponents"],
      barClass: "bg-sky-400",
      textClass: "text-sky-400",
   },
   {
      id: "geometry_applied",
      label: "Geometry & Applied",
      shortLabel: "Geometry",
      archetypes: ["math_geometry", "math_probability", "math_word_units"],
      barClass: "bg-violet-400",
      textClass: "text-violet-400",
   },
];

export const ADVANCED_MATH_PILLARS: ReadonlyArray<{
   id: string;
   label: string;
   shortLabel: string;
   archetypes: readonly string[];
   barClass: string;
   textClass: string;
}> = [
   {
      id: "calculus_analysis",
      label: "Calculus & Analysis",
      shortLabel: "Calculus",
      archetypes: ["adv_math_derivatives", "adv_math_integrals", "adv_math_limits_series"],
      barClass: "bg-cyan-400",
      textClass: "text-cyan-400",
   },
   {
      id: "algebra_complex",
      label: "Algebra & Complex",
      shortLabel: "Algebra",
      archetypes: ["adv_math_quadratics", "adv_math_logs_exp", "adv_math_complex"],
      barClass: "bg-amber-400",
      textClass: "text-amber-400",
   },
   {
      id: "linear_trig",
      label: "Linear Algebra & Trig",
      shortLabel: "Linear/Trig",
      archetypes: ["adv_math_trig", "adv_math_matrices", "adv_math_vectors_conics"],
      barClass: "bg-emerald-400",
      textClass: "text-emerald-400",
   },
   {
      id: "discrete_number",
      label: "Discrete & Number Theory",
      shortLabel: "Discrete",
      archetypes: [
         "adv_math_combinatorics",
         "adv_math_adv_probability",
         "adv_math_number_theory",
      ],
      barClass: "bg-violet-400",
      textClass: "text-violet-400",
   },
];

function getPillarsForCategory(category: string) {
   return category === "advanced_maths" ? ADVANCED_MATH_PILLARS : BASIC_MATH_PILLARS;
}

/** Thematic rank title for Basic Maths or Advanced Mathematics based on ELO. */
export function getMathRankTitle(rating: number, category: string): string {
   if (category === "advanced_maths") {
      if (rating >= 1700) return "Fields Medalist";
      if (rating >= 1450) return "Theorist";
      if (rating >= 1200) return "Algebraist";
      if (rating >= 950) return "Geometer";
      if (rating >= 750) return "Analyst";
      return "Initiate";
   }
   if (rating >= 1700) return "Human Computer";
   if (rating >= 1450) return "Number Master";
   if (rating >= 1200) return "Mathemagician";
   if (rating >= 950) return "Arithmetician";
   if (rating >= 750) return "Calculator";
   return "Counter";
}

function readJson<T>(key: string, fallback: T): T {
   try {
      const raw = safeLocalStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return (parsed ?? fallback) as T;
   } catch {
      return fallback;
   }
}

function writeJson(key: string, value: unknown): void {
   try {
      safeLocalStorage.setItem(key, JSON.stringify(value));
   } catch {
      /* ignore quota errors */
   }
}

export function loadLocalMathSkillStats(): MathSkillStatsMap {
   const parsed = readJson<MathSkillStatsMap>(MATH_SKILL_STATS_KEY, {});
   return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
}

function saveLocalMathSkillStats(stats: MathSkillStatsMap): void {
   writeJson(MATH_SKILL_STATS_KEY, stats);
}

function loadRecordedMatchIds(): string[] {
   const parsed = readJson<string[]>(MATH_RECORDED_MATCHES_KEY, []);
   return Array.isArray(parsed) ? parsed : [];
}

function markMatchRecorded(matchId: string): boolean {
   const key = matchId.trim();
   if (!key) return true;
   const existing = loadRecordedMatchIds();
   if (existing.includes(key)) return false;
   const updated = [...existing, key].slice(-MAX_RECORDED_MATCHES);
   writeJson(MATH_RECORDED_MATCHES_KEY, updated);
   return true;
}

export function normalizeMathArchetype(type?: string | null, category?: string | null): string | null {
   const key = (type || "").trim().toLowerCase();
   if (key.startsWith("adv_math_")) return key;
   if (key.startsWith("math_")) {
      if (key === "math_calculation") return "math_arithmetic";
      if (key === "math_fraction") return "math_fractions";
      if (key === "math_percentage") return "math_percentages";
      if (key === "math_ratio") return "math_ratios";
      if (key === "math_sequence") return "math_sequences";
      return key;
   }
   if (category === "advanced_maths") return "adv_math_derivatives";
   if (category === "maths" || category === "math_fundamentals") return "math_arithmetic";
   return null;
}

export function recordMathMatchPerformance(
   matchId: string,
   category: string | undefined,
   questions: ReadonlyArray<{ type?: string }>,
   answers: ReadonlyArray<{ question_idx?: number; correct?: boolean; time_taken?: number }>,
): MathSkillStatsMap {
   const stats = loadLocalMathSkillStats();
   if (!Array.isArray(questions) || questions.length === 0) return stats;
   const isMathMatch =
      category === "maths" ||
      category === "advanced_maths" ||
      category === "math_fundamentals" ||
      questions.some((q) => isMathQuestion(q, category));
   if (!isMathMatch) return stats;

   if (!markMatchRecorded(matchId)) return stats;

   const deltas = new Map<string, MathArchetypeStat>();

   answers.forEach((ans, idx) => {
      const qIdx = typeof ans.question_idx === "number" ? ans.question_idx : idx;
      const q = questions[qIdx];
      if (!q || !isMathQuestion(q, category)) return;

      const arch = normalizeMathArchetype(q.type, category);
      if (!arch) return;

      const timeMs =
         typeof ans.time_taken === "number" && Number.isFinite(ans.time_taken) && ans.time_taken >= 0
            ? Math.round(Math.min(15, ans.time_taken) * 1000)
            : 0;
      const isCorrect = Boolean(ans.correct);

      const cur = stats[arch] || { attempts: 0, correct: 0, totalTimeMs: 0 };
      stats[arch] = {
         attempts: cur.attempts + 1,
         correct: cur.correct + (isCorrect ? 1 : 0),
         totalTimeMs: cur.totalTimeMs + timeMs,
      };

      const d = deltas.get(arch) || { attempts: 0, correct: 0, totalTimeMs: 0 };
      deltas.set(arch, {
         attempts: d.attempts + 1,
         correct: d.correct + (isCorrect ? 1 : 0),
         totalTimeMs: d.totalTimeMs + timeMs,
      });
   });

   saveLocalMathSkillStats(stats);

   if (deltas.size > 0) {
      const payload = Array.from(deltas.entries()).map(([archetype, d]) => ({
         archetype,
         attempts: d.attempts,
         correct: d.correct,
         total_time_ms: d.totalTimeMs,
      }));
      void pushMathSkillDeltasToServer(payload);
   }

   return stats;
}

async function pushMathSkillDeltasToServer(
   deltas: Array<{ archetype: string; attempts: number; correct: number; total_time_ms: number }>,
): Promise<void> {
   try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user?.id) return;
      await supabase.rpc("upsert_wordup_math_skill_stats", { p_deltas: deltas });
   } catch {
      /* non-fatal when offline or migration not yet applied */
   }
}

export async function syncMathSkillStatsFromServer(): Promise<MathSkillStatsMap> {
   const local = loadLocalMathSkillStats();
   try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid) return local;

      const { data, error } = await supabase
         .from("wordup_math_skill_stats")
         .select("archetype, attempts, correct, total_time_ms")
         .eq("user_id", uid);

      if (error || !Array.isArray(data)) return local;

      const merged: MathSkillStatsMap = { ...local };
      const toPushBack: Array<{
         archetype: string;
         attempts: number;
         correct: number;
         total_time_ms: number;
      }> = [];
      const remoteSet = new Set<string>();

      for (const row of data) {
         const arch = String(row.archetype || "").trim();
         if (!arch) continue;
         remoteSet.add(arch);
         const remoteStat: MathArchetypeStat = {
            attempts: Number(row.attempts) || 0,
            correct: Number(row.correct) || 0,
            totalTimeMs: Number(row.total_time_ms) || 0,
         };
         const loc = merged[arch];
         if (!loc || remoteStat.attempts >= loc.attempts) {
            merged[arch] = remoteStat;
         } else {
            const diffAttempts = loc.attempts - remoteStat.attempts;
            const diffCorrect = Math.max(0, loc.correct - remoteStat.correct);
            const diffTime = Math.max(0, loc.totalTimeMs - remoteStat.totalTimeMs);
            if (diffAttempts > 0) {
               toPushBack.push({
                  archetype: arch,
                  attempts: diffAttempts,
                  correct: Math.min(diffAttempts, diffCorrect),
                  total_time_ms: diffTime,
               });
            }
         }
      }

      for (const [arch, loc] of Object.entries(local)) {
         if (!remoteSet.has(arch) && loc.attempts > 0) {
            toPushBack.push({
               archetype: arch,
               attempts: loc.attempts,
               correct: loc.correct,
               total_time_ms: loc.totalTimeMs,
            });
         }
      }

      saveLocalMathSkillStats(merged);
      if (toPushBack.length > 0) {
         void pushMathSkillDeltasToServer(toPushBack);
      }
      return merged;
   } catch {
      return local;
   }
}

export function computeMathMasterySummary(
   category: string,
   statsOverride?: MathSkillStatsMap,
): MathMasterySummary {
   const stats = statsOverride ?? loadLocalMathSkillStats();
   const pillarDefs = getPillarsForCategory(category);
   const allowedArchetypes = new Set(pillarDefs.flatMap((p) => p.archetypes));

   let totalAttempts = 0;
   let totalCorrect = 0;

   const pillars: MathPillarSummary[] = pillarDefs.map((p) => {
      let attempts = 0;
      let correct = 0;
      let totalTimeMs = 0;

      for (const arch of p.archetypes) {
         const s = stats[arch];
         if (!s) continue;
         attempts += s.attempts;
         correct += s.correct;
         totalTimeMs += s.totalTimeMs;
      }

      totalAttempts += attempts;
      totalCorrect += correct;

      return {
         id: p.id,
         label: p.label,
         shortLabel: p.shortLabel,
         attempts,
         correct,
         accuracyPct: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
         avgTimeSec: attempts > 0 && totalTimeMs > 0 ? Number((totalTimeMs / attempts / 1000).toFixed(1)) : null,
         barClass: p.barClass,
         textClass: p.textClass,
      };
   });

   let weakest: MathMasterySummary["weakestArchetype"] = null;
   for (const [arch, s] of Object.entries(stats)) {
      if (!allowedArchetypes.has(arch) || s.attempts < 2) continue;
      const acc = Math.round((s.correct / s.attempts) * 100);
      if (!weakest || acc < weakest.accuracyPct || (acc === weakest.accuracyPct && s.attempts > weakest.attempts)) {
         weakest = {
            archetype: arch,
            label: formatQuestionTypeBadge(arch),
            accuracyPct: acc,
            attempts: s.attempts,
         };
      }
   }

   return {
      pillars,
      totalAttempts,
      totalCorrect,
      overallAccuracyPct: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
      weakestArchetype: weakest,
   };
}

export function getWeakMathArchetypes(
   category: string,
   minAttempts: number = 3,
   limit: number = 3,
): string[] {
   const stats = loadLocalMathSkillStats();
   const allowed = new Set(getPillarsForCategory(category).flatMap((p) => p.archetypes));
   return Object.entries(stats)
      .filter(([arch, s]) => allowed.has(arch) && s.attempts >= minAttempts)
      .map(([arch, s]) => ({ arch, acc: s.correct / s.attempts, attempts: s.attempts }))
      .filter((item) => item.acc < 0.78)
      .sort((a, b) => a.acc - b.acc || b.attempts - a.attempts)
      .slice(0, limit)
      .map((item) => item.arch);
}

export interface MathMatchDomainBreakdownItem {
   id: string;
   shortLabel: string;
   correct: number;
   total: number;
   textClass: string;
}

export function computeMathMatchDomainBreakdown(
   category: string,
   questions: ReadonlyArray<{ type?: string }>,
   answers: ReadonlyArray<{ question_idx?: number; correct?: boolean }>,
): MathMatchDomainBreakdownItem[] {
   const pillarDefs = getPillarsForCategory(category);
   const buckets = new Map<string, { correct: number; total: number }>();

   answers.forEach((ans, idx) => {
      const qIdx = typeof ans.question_idx === "number" ? ans.question_idx : idx;
      const q = questions[qIdx];
      if (!q) return;
      const arch = normalizeMathArchetype(q.type, category);
      if (!arch) return;
      const pillar = pillarDefs.find((p) => p.archetypes.includes(arch));
      if (!pillar) return;

      const cur = buckets.get(pillar.id) || { correct: 0, total: 0 };
      cur.total += 1;
      if (ans.correct) cur.correct += 1;
      buckets.set(pillar.id, cur);
   });

   return pillarDefs
      .filter((p) => (buckets.get(p.id)?.total ?? 0) > 0)
      .map((p) => {
         const b = buckets.get(p.id)!;
         return {
            id: p.id,
            shortLabel: p.shortLabel,
            correct: b.correct,
            total: b.total,
            textClass: p.textClass,
         };
      });
}

// ── Saved Formulas Notebook (local-first + Supabase wordup_saved_rules sync) ──

export function buildMathFormulaKey(q: {
   id?: string;
   conceptKey?: string;
   prompt?: string;
}): string {
   if (q.conceptKey) {
      const norm = normalizeConceptKey(q.conceptKey);
      if (norm) return `math:c:${norm}`;
   }
   if (q.id && isQuestionUuid(q.id)) {
      return `math:id:${q.id.trim().toLowerCase()}`;
   }
   return `math:p:${(normalizePromptKey(q.prompt || "") ?? "").slice(0, 110)}`;
}

export function loadLocalSavedMathFormulas(category?: string): SavedMathFormula[] {
   const all = readJson<SavedMathFormula[]>(MATH_SAVED_FORMULAS_KEY, []);
   if (!Array.isArray(all)) return [];
   if (!category) return all;
   const targetCat = category === "advanced_maths" ? "advanced_maths" : "maths";
   return all.filter((f) => f.category === targetCat);
}

function saveLocalSavedMathFormulas(items: SavedMathFormula[]): void {
   writeJson(MATH_SAVED_FORMULAS_KEY, items.slice(0, MAX_SAVED_FORMULAS));
}

export function toggleSavedMathFormula(
   q: {
      id?: string;
      type?: string;
      conceptKey?: string;
      prompt: string;
      answer: string;
      explanation?: string;
   },
   category: string = "maths",
): { saved: boolean; formulas: SavedMathFormula[] } {
   const targetCat: "maths" | "advanced_maths" =
      category === "advanced_maths" || isAdvancedMathQuestion(q, category) ? "advanced_maths" : "maths";
   const ruleKey = buildMathFormulaKey(q);
   const all = loadLocalSavedMathFormulas();
   const existsIdx = all.findIndex((r) => r.ruleKey === ruleKey);

   if (existsIdx >= 0) {
      const updated = [...all.slice(0, existsIdx), ...all.slice(existsIdx + 1)];
      saveLocalSavedMathFormulas(updated);
      void deleteSavedFormulaFromServer(ruleKey);
      return { saved: false, formulas: updated.filter((r) => r.category === targetCat) };
   }

   const entry: SavedMathFormula = {
      ruleKey,
      category: targetCat,
      archetype:
         normalizeMathArchetype(q.type, targetCat) ||
         (targetCat === "advanced_maths" ? "adv_math_derivatives" : "math_arithmetic"),
      prompt: q.prompt,
      answer: q.answer,
      explanation: q.explanation || `Answer: ${q.answer}`,
      savedAt: new Date().toISOString(),
   };
   const updated = [entry, ...all].slice(0, MAX_SAVED_FORMULAS);
   saveLocalSavedMathFormulas(updated);
   void upsertSavedFormulaToServer(entry);
   return { saved: true, formulas: updated.filter((r) => r.category === targetCat) };
}

export function removeSavedMathFormula(ruleKey: string, category?: string): SavedMathFormula[] {
   const all = loadLocalSavedMathFormulas();
   const updated = all.filter((r) => r.ruleKey !== ruleKey);
   saveLocalSavedMathFormulas(updated);
   void deleteSavedFormulaFromServer(ruleKey);
   if (!category) return updated;
   const targetCat = category === "advanced_maths" ? "advanced_maths" : "maths";
   return updated.filter((r) => r.category === targetCat);
}

async function upsertSavedFormulaToServer(entry: SavedMathFormula): Promise<void> {
   try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid) return;
      await supabase.from("wordup_saved_rules").upsert(
         {
            user_id: uid,
            category: entry.category,
            rule_key: entry.ruleKey,
            archetype: entry.archetype,
            prompt: entry.prompt,
            answer: entry.answer,
            explanation: entry.explanation,
            saved_at: entry.savedAt,
         },
         { onConflict: "user_id,rule_key" },
      );
   } catch {
      /* non-fatal */
   }
}

async function deleteSavedFormulaFromServer(ruleKey: string): Promise<void> {
   try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid) return;
      await supabase
         .from("wordup_saved_rules")
         .delete()
         .eq("user_id", uid)
         .eq("rule_key", ruleKey);
   } catch {
      /* non-fatal */
   }
}

export async function syncSavedMathFormulasFromServer(category: string): Promise<SavedMathFormula[]> {
   const targetCat: "maths" | "advanced_maths" =
      category === "advanced_maths" ? "advanced_maths" : "maths";
   const localAll = loadLocalSavedMathFormulas();
   const localForCat = localAll.filter((r) => r.category === targetCat);

   try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid) return localForCat;

      const { data, error } = await supabase
         .from("wordup_saved_rules")
         .select("rule_key, category, archetype, prompt, answer, explanation, saved_at")
         .eq("user_id", uid)
         .eq("category", targetCat)
         .order("saved_at", { ascending: false })
         .limit(MAX_SAVED_FORMULAS);

      if (error || !Array.isArray(data)) return localForCat;

      const byKey = new Map<string, SavedMathFormula>();
      for (const r of localAll) {
         byKey.set(r.ruleKey, r);
      }

      const remoteKeys = new Set<string>();
      for (const row of data) {
         const ruleKey = String(row.rule_key || "").trim();
         if (!ruleKey) continue;
         remoteKeys.add(ruleKey);
         byKey.set(ruleKey, {
            ruleKey,
            category: targetCat,
            archetype: String(row.archetype || (targetCat === "advanced_maths" ? "adv_math_derivatives" : "math_arithmetic")),
            prompt: String(row.prompt || ""),
            answer: String(row.answer || ""),
            explanation: String(row.explanation || ""),
            savedAt: String(row.saved_at || new Date().toISOString()),
         });
      }

      for (const loc of localForCat) {
         if (!remoteKeys.has(loc.ruleKey)) {
            void upsertSavedFormulaToServer(loc);
         }
      }

      const mergedAll = Array.from(byKey.values())
         .sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime())
         .slice(0, MAX_SAVED_FORMULAS);
      saveLocalSavedMathFormulas(mergedAll);
      return mergedAll.filter((r) => r.category === targetCat);
   } catch {
      return localForCat;
   }
}
