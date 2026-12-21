import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
   buildFlagContinentGridQuestion,
   buildFlagGridPickQuestion,
   buildLowPoolFallbackQuestion,
   fetchEntityPoolWithWidening,
   FLAG_BEARER_FALLBACK_ENTITIES,
   normalizeFlagContinent,
   topUpFlagBearerEntities,
   type EntityRpcParams,
   type RawWordupEntity,
} from "../../supabase/functions/generate-match-questions/entityPoolUtils.ts";
import { QUESTION_TEMPLATES } from "../../supabase/functions/generate-match-questions/templates.ts";
import {
   createSeededRandom,
   hashSeed,
} from "../../supabase/functions/generate-match-questions/utils.ts";

describe("Flag Bearer entity pool widening & fallback regression suite", () => {
   const turkmenistan: RawWordupEntity = {
      id: "11111111-1111-4111-8111-111111111111",
      type: "flag_bearer",
      label: "Turkmenistan",
      metadata: {
         flag_code: "tm",
         continent: "Asia",
         capital: "Ashgabat",
         primary_language: "Turkmen",
      },
      difficulty: 5,
      total_seen: 0,
   };

   it("passes all 6 RPC params on every pass so targetDifficulty=5 widening never triggers PGRST203", async () => {
      const seenFlags: RawWordupEntity[] = [
         {
            id: "22222222-2222-4222-8222-222222222222",
            type: "flag_bearer",
            label: "Nigeria",
            metadata: { flag_code: "ng", continent: "Africa" },
            difficulty: 1,
            total_seen: 3,
         },
         {
            id: "33333333-3333-4333-8333-333333333333",
            type: "flag_bearer",
            label: "Kazakhstan",
            metadata: { flag_code: "kz", continent: "Asia" },
            difficulty: 4,
            total_seen: 2,
         },
         {
            id: "44444444-4444-4444-8444-444444444444",
            type: "flag_bearer",
            label: "Uzbekistan",
            metadata: { flag_code: "uz", continent: "Asia" },
            difficulty: 4,
            total_seen: 2,
         },
         {
            id: "55555555-5555-4555-8555-555555555555",
            type: "flag_bearer",
            label: "Kyrgyzstan",
            metadata: { flag_code: "kg", continent: "Asia" },
            difficulty: 5,
            total_seen: 1,
         },
         {
            id: "66666666-6666-4666-8666-666666666666",
            type: "flag_bearer",
            label: "Japan",
            metadata: { flag_code: "jp", continent: "Asia" },
            difficulty: 1,
            total_seen: 4,
         },
         {
            id: "77777777-7777-4777-8777-777777777777",
            type: "flag_bearer",
            label: "France",
            metadata: { flag_code: "fr", continent: "Europe" },
            difficulty: 1,
            total_seen: 4,
         },
         {
            id: "88888888-8888-4888-8888-888888888888",
            type: "flag_bearer",
            label: "Brazil",
            metadata: { flag_code: "br", continent: "South America" },
            difficulty: 1,
            total_seen: 4,
         },
      ];

      const recordedCalls: EntityRpcParams[] = [];

      // Simulate strict PostgREST behavior where omitting p_difficulty_min or p_exclude_seen
      // would fail with PGRST203 overload ambiguity.
      const fetchEntities = async (params: EntityRpcParams): Promise<RawWordupEntity[]> => {
         expect(Object.keys(params).sort()).toEqual([
            "p_category",
            "p_difficulty_max",
            "p_difficulty_min",
            "p_exclude_seen",
            "p_limit_per_type",
            "p_user_ids",
         ]);
         recordedCalls.push(params);

         if (params.p_exclude_seen) {
            return [turkmenistan];
         }
         return [turkmenistan, ...seenFlags];
      };

      const result = await fetchEntityPoolWithWidening({
         category: "flag_bearer",
         playerIds: ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"],
         targetDifficulty: 5,
         targetQuestionCount: 7,
         fetchEntities,
      });

      expect(result.usedPass2).toBe(true);
      expect(result.usedPass3).toBe(false);
      // Pass 1 (exclude_seen=true) + Pass 2 (exclude_seen=false); no stretch calls at difficulty=5
      expect(recordedCalls).toHaveLength(2);
      expect(recordedCalls[0].p_exclude_seen).toBe(true);
      expect(recordedCalls[1].p_exclude_seen).toBe(false);
      expect(recordedCalls[1].p_difficulty_min).toBeNull();

      // Widened pool has all 8 distinct countries with Turkmenistan first and not duplicated
      expect(result.comfortEntities).toHaveLength(8);
      expect(result.comfortEntities[0].label).toBe("Turkmenistan");
      expect(new Set(result.comfortEntities.map((e) => e.id)).size).toBe(8);
   });

   it("runs Pass 3 unrestricted difficulty fallback when Pass 2 is still sparse", async () => {
      const recordedCalls: EntityRpcParams[] = [];
      const hardFlags: RawWordupEntity[] = [
         turkmenistan,
         { id: "2", label: "Bhutan", metadata: { flag_code: "bt", continent: "Asia" }, difficulty: 5 },
         { id: "3", label: "Nepal", metadata: { flag_code: "np", continent: "Asia" }, difficulty: 4 },
         { id: "4", label: "Mongolia", metadata: { flag_code: "mn", continent: "Asia" }, difficulty: 4 },
      ];

      const fetchEntities = async (params: EntityRpcParams): Promise<RawWordupEntity[]> => {
         recordedCalls.push(params);
         if (params.p_difficulty_max === null && params.p_difficulty_min === null) {
            return hardFlags;
         }
         // Beginner difficulty (1..3) has only 1 matching entity in DB
         return params.p_difficulty_max !== null && params.p_difficulty_max <= 3
            ? [{ id: "1", label: "Nigeria", metadata: { flag_code: "ng", continent: "Africa" }, difficulty: 1 }]
            : [];
      };

      const result = await fetchEntityPoolWithWidening({
         category: "flag_bearer",
         playerIds: ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"],
         targetDifficulty: 1,
         targetQuestionCount: 7,
         fetchEntities,
      });

      expect(result.usedPass2).toBe(true);
      expect(result.usedPass3).toBe(true);
      const pass3Call = recordedCalls[recordedCalls.length - 1];
      expect(pass3Call.p_difficulty_max).toBeNull();
      expect(pass3Call.p_difficulty_min).toBeNull();
      expect(pass3Call.p_exclude_seen).toBe(false);

      const allIds = [...result.comfortEntities, ...result.stretchEntities].map((e) => e.id);
      expect(allIds).toHaveLength(5);
      expect(new Set(allIds).size).toBe(5);
   });

   it("deduplicates overlapping entities across Pass 2 comfort and stretch buckets", async () => {
      const overlapEntity: RawWordupEntity = {
         id: "overlap-1",
         label: "Kenya",
         metadata: { flag_code: "ke", continent: "Africa" },
         difficulty: 2,
      };
      const fetchEntities = async (params: EntityRpcParams): Promise<RawWordupEntity[]> => {
         if (params.p_exclude_seen) return [];
         return [
            overlapEntity,
            { id: "c-2", label: "Ghana", metadata: { flag_code: "gh", continent: "Africa" }, difficulty: 2 },
            { id: "c-3", label: "Egypt", metadata: { flag_code: "eg", continent: "Africa" }, difficulty: 2 },
            { id: "c-4", label: "Morocco", metadata: { flag_code: "ma", continent: "Africa" }, difficulty: 2 },
            { id: "c-5", label: "Nigeria", metadata: { flag_code: "ng", continent: "Africa" }, difficulty: 1 },
            { id: "c-6", label: "Senegal", metadata: { flag_code: "sn", continent: "Africa" }, difficulty: 3 },
            { id: "c-7", label: "Ethiopia", metadata: { flag_code: "et", continent: "Africa" }, difficulty: 3 },
         ];
      };

      const result = await fetchEntityPoolWithWidening({
         category: "flag_bearer",
         playerIds: [],
         targetDifficulty: 2,
         targetQuestionCount: 7,
         fetchEntities,
      });

      const combinedIds = [...result.comfortEntities, ...result.stretchEntities].map((e) => e.id);
      expect(combinedIds.filter((id) => id === "overlap-1")).toHaveLength(1);
   });

   it("tops up sparse Flag Bearer pools without duplicating existing countries or flag codes", () => {
      const rng = createSeededRandom(hashSeed("flag-topup-test"));
      const toppedUp = topUpFlagBearerEntities([turkmenistan], 15, rng);

      expect(toppedUp).toHaveLength(15);
      expect(toppedUp[0].id).toBe(turkmenistan.id);

      const labels = toppedUp.map((e) => e.label.toLowerCase());
      const codes = toppedUp.map((e) => String(e.metadata?.flag_code ?? "").toLowerCase());
      expect(new Set(labels).size).toBe(15);
      expect(new Set(codes).size).toBe(15);
      expect(codes.filter((c) => c === "tm")).toHaveLength(1);
   });

   it("validates every built-in Flag Bearer fallback country has clean metadata", () => {
      expect(FLAG_BEARER_FALLBACK_ENTITIES.length).toBeGreaterThanOrEqual(40);
      const codes = new Set<string>();
      const labels = new Set<string>();
      for (const country of FLAG_BEARER_FALLBACK_ENTITIES) {
         const code = String(country.metadata?.flag_code ?? "");
         expect(code).toMatch(/^[a-z]{2}$/);
         expect(codes.has(code)).toBe(false);
         codes.add(code);

         expect(labels.has(country.label.toLowerCase())).toBe(false);
         labels.add(country.label.toLowerCase());
         expect(String(country.metadata?.continent ?? "").length).toBeGreaterThan(0);
         expect(String(country.metadata?.capital ?? "").length).toBeGreaterThan(0);
         expect(String(country.metadata?.primary_language ?? "").length).toBeGreaterThan(0);
      }
   });

   it("never leaks the answer or emits Unknown/None/All in single-entity Flag Bearer fallback", () => {
      const answerPositions = new Set<number>();
      for (let i = 0; i < 30; i++) {
         const rng = createSeededRandom(hashSeed(`tm-fallback-${i}`));
         const q = buildLowPoolFallbackQuestion(turkmenistan, "flag_bearer", rng);

         expect(q.prompt.toLowerCase()).not.toContain("turkmenistan");
         expect(q.prompt).not.toMatch(/^Identify:/i);
         expect(q.answer).toBe("Turkmenistan");
         expect(q.imageUrl).toBe("tm");
         expect(q.choices).toHaveLength(4);
         expect(new Set(q.choices).size).toBe(4);
         expect(q.choices).toContain("Turkmenistan");
         expect(q.choices).not.toContain("Unknown");
         expect(q.choices).not.toContain("None");
         expect(q.choices).not.toContain("All");

         answerPositions.add(q.choices.indexOf("Turkmenistan"));
      }
      // Choices must actually be shuffled across seeds, never pinned to option 0
      expect(answerPositions.size).toBeGreaterThanOrEqual(3);
   });

   it("builds safe non-leaking fallback questions for non-flag emergency entities", () => {
      const chemRng = createSeededRandom(hashSeed("chem-emergency"));
      const chemQ = buildLowPoolFallbackQuestion(
         { id: "h", label: "Hydrogen", metadata: { symbol: "H", atomic_number: "1" } },
         "chemistry",
         chemRng,
      );
      expect(chemQ.prompt).not.toMatch(/^Identify:/i);
      expect(chemQ.choices).toHaveLength(4);
      expect(chemQ.choices).toContain("1");
      expect(chemQ.choices).not.toContain("Unknown");

      const bibleRng = createSeededRandom(hashSeed("bible-emergency"));
      const bibleQ = buildLowPoolFallbackQuestion(
         { id: "g", label: "Genesis", metadata: { testament: "Old", author: "Moses" } },
         "bible_books",
         bibleRng,
      );
      expect(bibleQ.prompt).not.toMatch(/^Identify:/i);
      expect(bibleQ.choices).toEqual(["True", "False"]);
      expect(["True", "False"]).toContain(bibleQ.answer);
   });

   it("verifies index.ts and SQL migrations remove the old degenerate fallback and stale overloads", () => {
      const root = process.cwd();
      const indexSource = readFileSync(
         resolve(root, "supabase/functions/generate-match-questions/index.ts"),
         "utf8",
      );
      expect(indexSource).not.toContain("prompt: `Identify: ${label}`");
      expect(indexSource).not.toContain('[label, "Unknown", "None", "All"]');

      for (const relPath of [
         "supabase/migrations/20261212180000_drop_stale_get_wordup_entities_v2_overloads.sql",
         "sql_scripts/153_drop_stale_get_wordup_entities_v2_overloads.sql",
      ]) {
         const sql = readFileSync(resolve(root, relPath), "utf8");
         expect(sql).toContain("DROP FUNCTION IF EXISTS public.get_wordup_entities_v2(VARCHAR, UUID[], INT);");
         expect(sql).toContain("DROP FUNCTION IF EXISTS public.get_wordup_entities_v2(VARCHAR, UUID[], INT, INT);");
         expect(sql).toContain("NOTIFY pgrst, 'reload schema';");
      }
   });

   it("never injects random misspellings (CANADE giveaway) into entity questions", () => {
      const root = process.cwd();
      const indexSource = readFileSync(
         resolve(root, "supabase/functions/generate-match-questions/index.ts"),
         "utf8",
      );
      const utilsSource = readFileSync(
         resolve(root, "supabase/functions/generate-match-questions/utils.ts"),
         "utf8",
      );

      expect(indexSource).not.toContain("getBelievableMisspelling");
      expect(utilsSource).not.toContain("getBelievableMisspelling");
   });

   it("keeps every flag_bearer template 100% visual by requiring flag_code", () => {
      const flagTemplates = QUESTION_TEMPLATES.filter((t) => t.category === "flag_bearer");
      expect(flagTemplates.length).toBeGreaterThanOrEqual(11);
      expect(flagTemplates.some((t) => t.id === "flag_pick_image")).toBe(true);
      for (const tmpl of flagTemplates) {
         expect(tmpl.requiredKeys).toContain("flag_code");
      }
   });

   it("normalizes Americas and Oceania continents accurately including Caribbean ISO-2 codes", () => {
      expect(normalizeFlagContinent("Americas", "ca")).toBe("North America");
      expect(normalizeFlagContinent("Americas", "us")).toBe("North America");
      expect(normalizeFlagContinent("Americas", "tt")).toBe("North America");
      expect(normalizeFlagContinent("Americas", "lc")).toBe("North America");
      expect(normalizeFlagContinent("Americas", "bb")).toBe("North America");
      expect(normalizeFlagContinent("Americas", "br")).toBe("South America");
      expect(normalizeFlagContinent("Americas", "ar")).toBe("South America");
      expect(normalizeFlagContinent("Australia", "au")).toBe("Oceania");
      expect(normalizeFlagContinent("Europe", "ie")).toBe("Europe");
   });

   it("enforces exact 3-in / 1-out and 1-in / 3-out visual 2x2 flag grid invariants across 500 seeds (even on sparse pools)", () => {
      const continentByCode = new Map<string, string>();
      const labelByCode = new Map<string, string>();
      for (const c of FLAG_BEARER_FALLBACK_ENTITIES) {
         const code = String(c.metadata?.flag_code ?? "").toLowerCase();
         continentByCode.set(code, String(c.metadata?.continent ?? ""));
         labelByCode.set(code, c.label);
      }

      // Sparse DB slice with only 2 European countries + 1 North American country
      // (previously triggered the >= 2 padding bug that injected a 2nd non-European country)
      const sparseSlice: RawWordupEntity[] = [
         { id: "e-1", type: "flag_bearer", label: "Ireland", metadata: { flag_code: "ie", continent: "Europe" } },
         { id: "e-2", type: "flag_bearer", label: "Albania", metadata: { flag_code: "al", continent: "Europe" } },
         { id: "e-3", type: "flag_bearer", label: "Canada", metadata: { flag_code: "ca", continent: "North America" } },
      ];
      continentByCode.set("ie", "Europe");
      labelByCode.set("ie", "Ireland");
      continentByCode.set("al", "Europe");
      labelByCode.set("al", "Albania");

      for (let i = 0; i < 250; i++) {
         const rng = createSeededRandom(hashSeed(`not-same-fuzz-${i}`));
         const anchor = sparseSlice[i % sparseSlice.length];
         const targetCont = String(anchor.metadata?.continent);
         const q = buildFlagContinentGridQuestion(
            "not_same",
            anchor,
            sparseSlice,
            `Which of these flags is NOT from ${targetCont}?`,
            rng,
         );

         expect(q).not.toBeNull();
         expect(q!.imageUrl).toBeUndefined();
         expect(q!.suppress_image).toBe(true);
         expect(q!.choices).toHaveLength(4);
         expect(q!.imageUrls).toHaveLength(4);
         expect(new Set(q!.choices).size).toBe(4);
         expect(new Set(q!.imageUrls).size).toBe(4);
         expect(q!.choices).toContain(q!.answer);

         let inTarget = 0;
         let outTarget = 0;
         for (let idx = 0; idx < 4; idx++) {
            const code = q!.imageUrls![idx];
            expect(code).toMatch(/^[a-z]{2}$/);
            expect(labelByCode.get(code)).toBe(q!.choices[idx]);
            if (continentByCode.get(code) === targetCont) {
               inTarget++;
               expect(q!.choices[idx]).not.toBe(q!.answer);
            } else {
               outTarget++;
               expect(q!.choices[idx]).toBe(q!.answer);
            }
         }
         expect(inTarget).toBe(3);
         expect(outTarget).toBe(1);
      }

      for (let i = 0; i < 250; i++) {
         const rng = createSeededRandom(hashSeed(`same-fuzz-${i}`));
         const anchor = sparseSlice[i % sparseSlice.length];
         const targetCont = String(anchor.metadata?.continent);
         const q = buildFlagContinentGridQuestion(
            "same",
            anchor,
            sparseSlice,
            `Which of these flags is from the same continent (${targetCont}) as ${anchor.label}?`,
            rng,
         );

         expect(q).not.toBeNull();
         expect(q!.imageUrl).toBeUndefined();
         expect(q!.suppress_image).toBe(true);
         expect(q!.choices).toHaveLength(4);
         expect(q!.imageUrls).toHaveLength(4);
         expect(q!.choices).not.toContain(anchor.label);
         expect(q!.imageUrls).not.toContain(String(anchor.metadata?.flag_code).toLowerCase());

         let inTarget = 0;
         let outTarget = 0;
         for (let idx = 0; idx < 4; idx++) {
            const code = q!.imageUrls![idx];
            expect(labelByCode.get(code)).toBe(q!.choices[idx]);
            if (continentByCode.get(code) === targetCont) {
               inTarget++;
               expect(q!.choices[idx]).toBe(q!.answer);
            } else {
               outTarget++;
               expect(q!.choices[idx]).not.toBe(q!.answer);
            }
         }
         expect(inTarget).toBe(1);
         expect(outTarget).toBe(3);
      }

      // Exotic continent with no peers returns null cleanly (so caller falls back to flag_identify)
      const antarctica: RawWordupEntity = {
         id: "aq-1",
         type: "flag_bearer",
         label: "Antarctica",
         metadata: { flag_code: "aq", continent: "Antarctica" },
      };
      expect(
         buildFlagContinentGridQuestion(
            "not_same",
            antarctica,
            [antarctica],
            "Which of these flags is NOT from Antarctica?",
            createSeededRandom(hashSeed("aq-test")),
         ),
      ).toBeNull();
   });

   it("builds aligned 2x2 reverse flag-pick grids without leaking answer via imageUrl", () => {
      for (let i = 0; i < 60; i++) {
         const rng = createSeededRandom(hashSeed(`pick-flag-${i}`));
         const q = buildFlagGridPickQuestion(
            turkmenistan,
            [turkmenistan],
            "Which flag belongs to Turkmenistan?",
            rng,
         );
         expect(q).not.toBeNull();
         expect(q!.answer).toBe("Turkmenistan");
         expect(q!.imageUrl).toBeUndefined();
         expect(q!.suppress_image).toBe(true);
         expect(q!.choices).toHaveLength(4);
         expect(q!.imageUrls).toHaveLength(4);
         expect(new Set(q!.choices).size).toBe(4);
         expect(new Set(q!.imageUrls).size).toBe(4);
         const ansIdx = q!.choices.indexOf("Turkmenistan");
         expect(ansIdx).toBeGreaterThanOrEqual(0);
         expect(q!.imageUrls![ansIdx]).toBe("tm");
      }
   });

   it("keeps 169_fix_flag_bearer_handcrafted_typos SQL mirrors byte-identical and idempotent", () => {
      const root = process.cwd();
      const scriptSql = readFileSync(
         resolve(root, "sql_scripts/169_fix_flag_bearer_handcrafted_typos.sql"),
         "utf8",
      );
      const migrationSql = readFileSync(
         resolve(root, "supabase/migrations/20261226090000_fix_flag_bearer_handcrafted_typos.sql"),
         "utf8",
      );
      expect(scriptSql).toBe(migrationSql);
      expect(scriptSql).toContain("Which country flag is entirely red?");
      expect(scriptSql).toContain("Which country flag has vertical blue and yellow stripes?");
      expect(scriptSql).toContain("Which country flag has a red and white diagonal cross?");
      expect(scriptSql).toContain("NOT EXISTS");
   });
});
