import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";

import { CATEGORY_SUPER_MAP } from "./types.ts";
import { fetchQuestionConfigFromDB, getQuestionConfig } from "./questionConfig.ts";

import {
   createSeededRandom,
   seededShuffle,
   hashSeed,
   isNumeric,
   getNumericDistractors,
   getBelievableMisspelling,
} from "./utils.ts";
import { formatQuestionPrompt, cleanVal } from "./promptFormatter.ts";
import { generateMathsQuestion } from "./maths.ts";
import { generateEnglishQuestion } from "./english.ts";
import { generatePhysicsQuestion } from "./physics.ts";
import { generateChemistryQuestion } from "./chemistry.ts";
import { generateLogosQuestion } from "./logos.ts";
import { generateComputerScienceQuestion } from "./computers.ts";
import { generateMythologyQuestion } from "./mythology.ts";
import { generateAnatomyQuestion } from "./anatomy.ts";
import { generateCountryShapesQuestion } from "./country_shapes.ts";
import { generateSignsSymbolsQuestion } from "./signs_symbols.ts";
import { generateEmojiBlitzQuestion } from "./emoji_blitz.ts";
import { generateColorEyeQuestion } from "./color_eye.ts";
import { generateFootballKitsQuestion } from "./football_kits.ts";
import { generateLandmarksQuestion } from "./landmarks.ts";
import { generateAnimalsQuestion } from "./animals.ts";
import {
   generateRetentionSuiteQuestion,
   isRetentionSuiteArchetype,
   isRetentionSuiteCategory,
} from "./retentionSuite.ts";
import { getRandomMatchingTemplate, FAKE_BIBLE_BOOKS } from "./templates.ts";
import {
   buildLowPoolFallbackQuestion,
   fetchEntityPoolWithWidening,
   topUpFlagBearerEntities,
   type EntityRpcParams,
} from "./entityPoolUtils.ts";
import {
   computeEffectiveWeaveProbability,
   pickRoundMatchedHandcrafted,
} from "./shared/handcraftedWeave.ts";

// ── Crypto ───────────────────────────────────────────────────

async function generateSecureSessionKey(): Promise<string> {
   const key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"],
   );
   const raw = await crypto.subtle.exportKey("raw", key);
   return btoa(String.fromCharCode(...new Uint8Array(raw)));
}

async function encryptPayload(
   payload: string,
   base64Key: string,
): Promise<string> {
   const rawKey = Uint8Array.from(atob(base64Key), (c) => c.charCodeAt(0));
   const key = await crypto.subtle.importKey(
      "raw",
      rawKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"],
   );
   const iv = crypto.getRandomValues(new Uint8Array(12));
   const encoded = new TextEncoder().encode(payload);
   const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encoded,
   );
   const combined = new Uint8Array(iv.length + encrypted.byteLength);
   combined.set(iv, 0);
   combined.set(new Uint8Array(encrypted), iv.length);
   return btoa(String.fromCharCode(...combined));
}

const corsHeaders = {
   "Access-Control-Allow-Origin": "*",
   "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
};

// ── Generic entity-based question generator ──────────────────

const SKIP_KEYS = new Set([
   "_distractors",
   "_symbolDistractors",
   "_directorDistractors",
   "_entity_type",
   "id",
   "image",
   "images",
   "difficulty",
   "popularity",
   "aliases",
   "related",
   "facts",
   "primary_val",
   "secondary_val",
]);
const DEFAULT_WEIGHTS = [1, 1, 1, 1, 1, 1, 1, 1, 1];

function pickVariants(
   weights: number[],
   rng: () => number,
   count: number,
): number[] {
   const total = weights.reduce((a, b) => a + b, 0);
   const result: number[] = [];
   for (let i = 0; i < count; i++) {
      let variant: number;
      let attempts = 0;
      do {
         let roll = rng() * total;
         variant = 0;
         for (let v = 0; v < weights.length; v++) {
            roll -= weights[v];
            if (roll <= 0) {
               variant = v;
               break;
            }
         }
         attempts++;
      } while (i > 0 && variant === result[i - 1] && attempts < 10);
      result.push(variant);
   }
   return result;
}

function buildVariantTryOrder(
   assignedVariant: number,
   weights: number[],
): number[] {
   const others = weights
      .map((w, i) => ({ variant: i, weight: w }))
      .filter((item) => item.variant !== assignedVariant)
      .sort((a, b) => b.weight - a.weight);
   return [assignedVariant, ...others.map((o) => o.variant)];
}

function generateQuestion(
   seed: string,
   entity: any,
   allEntities: any[],
   variantOverride?: number,
   category?: string,
   variantWeights?: number[],
   customTemplates?: any[],
): any {
   const qObj = _generateQuestion(
      seed,
      entity,
      allEntities,
      variantOverride,
      category,
      variantWeights,
      customTemplates,
   );
   const meta = entity?.metadata || {};
   const rng = createSeededRandom(hashSeed(seed));

   // ── Choice count normalization safety: Ensure strictly 4 options (or 2 for T/F) ──
   if (qObj && qObj.choices && Array.isArray(qObj.choices)) {
      const isTrueFalse = qObj.choices.includes("True") && qObj.choices.includes("False");
      if (!isTrueFalse && qObj.answer) {
         const isBibleCategory = Boolean(category && category.toLowerCase().includes("bible"));
         const entityLabelPool = allEntities
            .map((e: { label?: unknown }) => String(e?.label ?? "").trim())
            .filter((lbl: string) => lbl && lbl !== qObj.answer);
         const bibleFallbackPool = [
            "Book of Thomas",
            "Genesis",
            "Exodus",
            "Leviticus",
            "Revelation",
            "Psalms",
            "Proverbs",
            "Isaiah",
            "Matthew",
            "Mark",
            "Luke",
            "John",
            "Acts",
            "Romans",
            "Corinthians"
         ];
         const fallbackPool = isBibleCategory
            ? bibleFallbackPool
            : seededShuffle(Array.from(new Set(entityLabelPool)), rng);
         const uniqueChoices = Array.from(new Set(qObj.choices)).filter((c) => Boolean(c));
         if (!uniqueChoices.includes(qObj.answer)) {
            uniqueChoices.unshift(qObj.answer);
         }
         if (uniqueChoices.length > 4) {
            const distractorsOnly = uniqueChoices.filter((c) => c !== qObj.answer).slice(0, 3);
            qObj.choices = seededShuffle([qObj.answer, ...distractorsOnly], rng);
         } else if (uniqueChoices.length < 4) {
            const padded = new Set(uniqueChoices);
            let fbIdx = 0;
            while (padded.size < 4 && fbIdx < fallbackPool.length) {
               const pad = fallbackPool[fbIdx++];
               if (pad !== qObj.answer) padded.add(pad);
            }
            let padCounter = 1;
            while (padded.size < 4) {
               padded.add(`Option ${padCounter++}`);
            }
            qObj.choices = seededShuffle(Array.from(padded), rng);
         } else {
            qObj.choices = uniqueChoices;
         }
      }
   }

   // ── Misspelling distractor injection (15% chance for non-language multiple choice) ──
   const isLanguageCategory =
      category === "english_language" ||
      category === "english_fundamentals" ||
      (category ? CATEGORY_SUPER_MAP[category] === "language_arts" : false);
   if (
      !isLanguageCategory &&
      qObj &&
      qObj.choices &&
      qObj.choices.length >= 4 &&
      qObj.answer &&
      qObj.choices.includes(qObj.answer)
   ) {
      const isTrueFalse =
         qObj.choices.includes("True") && qObj.choices.includes("False");
      if (!isTrueFalse && rng() < 0.15) {
         const misspelled = getBelievableMisspelling(qObj.answer, rng);
         if (
            misspelled &&
            misspelled !== qObj.answer &&
            !qObj.choices.includes(misspelled)
         ) {
            const distractorIndices: number[] = [];
            for (let i = 0; i < qObj.choices.length; i++) {
               if (qObj.choices[i] !== qObj.answer) {
                  distractorIndices.push(i);
               }
            }
            if (distractorIndices.length > 0) {
               const idxToReplace =
                  distractorIndices[
                     Math.floor(rng() * distractorIndices.length)
                  ];
               qObj.choices[idxToReplace] = misspelled;
            }
         }
      }
   }

   if (qObj?.suppress_image) {
      qObj.imageUrl = undefined;
   } else {
      const validImages = Array.isArray(meta.images) ? meta.images.filter(Boolean) : [];
      if (validImages.length > 0) {
         const imgIdx = Math.floor(rng() * validImages.length);
         const chosenImage = validImages[imgIdx];
         const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
         qObj.imageUrl = chosenImage.startsWith("http")
            ? chosenImage
            : `${supabaseUrl}/storage/v1/object/public/wordup-questions/${chosenImage}`;
      } else if (meta.image && typeof meta.image === "string" && meta.image.trim() !== "") {
         const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
         qObj.imageUrl = meta.image.startsWith("http")
            ? meta.image
            : `${supabaseUrl}/storage/v1/object/public/wordup-questions/${meta.image}`;
      } else if (meta.flag_code) {
         qObj.imageUrl = String(meta.flag_code).toLowerCase();
      }
   }

   // ── Relational Tautology Guard: Prevent self-referential choices or answers ──
   if (qObj && qObj.prompt && qObj.answer && entity?.label) {
      const promptLower = (qObj.prompt || "").toLowerCase();
      const entityLabelLower = (entity.label || "").toLowerCase();

      const isRelational = promptLower.includes("same continent") ||
         promptLower.includes("shares the same") ||
         promptLower.includes("in the same") ||
         promptLower.includes("shares a border with");

      if (isRelational) {
         if (qObj.answer.toLowerCase() === entityLabelLower) {
            const validChoices = (qObj.choices || []).filter((c: string) => c.toLowerCase() !== entityLabelLower);
            if (validChoices.length > 0) {
               qObj.answer = validChoices[0];
               if (qObj.explanation) {
                  qObj.explanation = qObj.explanation.replace(new RegExp(entity.label, "gi"), qObj.answer);
               }
            }
         }
         if (Array.isArray(qObj.choices)) {
            qObj.choices = qObj.choices.filter((c: string) => c.toLowerCase() !== entityLabelLower);
         }
      }
   }

   return qObj;
}

function censorWord(text: string, word: string): string {
   if (!text || !word) return text;
   const escaped = word.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
   const regex = new RegExp(`\\b${escaped}(s|es)?\\b`, "gi");
   return text.replace(regex, "_____");
}

function _generateQuestion(
   seed: string,
   entity: any,
   allEntities: any[],
   variantOverride?: number,
   category?: string,
   variantWeights?: number[],
   customTemplates?: any[],
): any {
   const rng = createSeededRandom(hashSeed(seed));
   const label = entity?.label || "Unknown";
   const meta = entity?.metadata || {};
   const categoryType = category || entity?.type || "";

   const workingEntities =
      categoryType === "flag_bearer" && allEntities.length < 4
         ? topUpFlagBearerEntities(allEntities, 12, rng)
         : allEntities;

   if (!entity || workingEntities.length < 2) {
      return buildLowPoolFallbackQuestion(entity, categoryType, rng);
   }
   allEntities = workingEntities;

   // ── Check if a handcrafted matrix template is available ──
   const template = getRandomMatchingTemplate(entity, categoryType, rng, customTemplates);
   if (template) {
      const promptPattern = seededShuffle(template.prompts, rng)[0];
      const explanationPattern = seededShuffle(template.explanations, rng)[0];

      const interpolate = (pattern: string) => {
         let result = pattern.replace(/{label}/g, label);
         // Also support type-name placeholders dynamically (e.g. {club}, {element})
         const entityTypeName = meta._entity_type;
         if (entityTypeName) {
            const rxType = new RegExp(`{${entityTypeName.toLowerCase()}}`, "g");
            result = result.replace(rxType, label);
         }
          template.requiredKeys.forEach((key) => {
             let val = cleanVal(String(meta[key] ?? ""));
             // Flip testament for NOT-in-testament questions
             if (template.id === "bible_not_in_testament" && key === "testament") {
                val = val === "Old" ? "New" : "Old";
             }
             if (
                key === "definition" ||
                key === "meaning" ||
                key === "example" ||
                key === "example_template" ||
                key === "idiom_meaning"
             ) {
                val = censorWord(val, label);
             }
             const rx = new RegExp(`{${key}}`, "g");
             result = result.replace(rx, val);
          });
         return result;
      };

      const promptText = interpolate(promptPattern);
       let explanationText = interpolate(explanationPattern);
      const answerKey = template.answerKey;
      let answerVal = label;
      let distValues: string[] = [];

      if (answerKey && meta[answerKey]) {
         answerVal = cleanVal(String(meta[answerKey]));
         distValues = allEntities
            .filter((e) => e.id !== entity.id && e.metadata?.[answerKey])
            .map((e) => cleanVal(String(e.metadata[answerKey])));
      } else {
         distValues = allEntities
            .filter((e) => {
               if (e.label === label) return false;
               // Exclude other entities that share the exact same key criteria value(s) to avoid double-correct options
               const isDuplicateMatch = template.requiredKeys.every((key) => {
                  return (
                     cleanVal(String(e.metadata?.[key] ?? "")) ===
                     cleanVal(String(meta[key] ?? ""))
                  );
               });
               return !isDuplicateMatch;
            })
            .map((e) => e.label);
      }

       let distractors = seededShuffle(
          [...new Set(distValues)].filter((v) => v !== answerVal),
          rng,
       ).slice(0, 3);

       // ── Smart Sensible Distractor Selection for Flag Bearer ──
       if (categoryType === "flag_bearer") {
          // Rule: Make distractors sensible (prefer countries from the same continent or sharing currency)
          if (!answerKey && meta.continent) {
             const sameContinentEntities = allEntities.filter(
                (e) => e.label !== label && e.id !== entity.id && e.metadata?.continent === meta.continent
             );
             if (sameContinentEntities.length >= 3) {
                distractors = seededShuffle(
                   [...new Set(sameContinentEntities.map((e) => e.label).filter((l) => l !== answerVal && l !== label))],
                   rng
                ).slice(0, 3);
             }
          }
       }

       // flag_same_continent: Pick 1 country from same continent (answerVal) and 3 from different continents (distractors)
       if (categoryType === "flag_bearer" && template.id === "flag_same_continent") {
          const continent = meta.continent;
          const sameContPeers = allEntities.filter(
             (e) => e.label !== label && e.id !== entity.id && e.metadata?.continent === continent
          );
          const diffContPeers = allEntities.filter(
             (e) => e.label !== label && e.id !== entity.id && e.metadata?.continent && e.metadata.continent !== continent
          );
          if (sameContPeers.length >= 1 && diffContPeers.length >= 3) {
             answerVal = seededShuffle(sameContPeers, rng)[0].label;
             distractors = seededShuffle(
                [...new Set(diffContPeers.map((e) => e.label).filter((l) => l !== label && l !== answerVal))],
                rng
             ).slice(0, 3);
             explanationText = `${answerVal} is located in ${continent}, sharing the same continent as ${label}.`;
          }
       }

       // flag_not_same_continent: Pick 3 countries from target continent (sameCont) and 1 country from another continent (answerVal)
       // Do not display a flag image because multiple countries are involved
       if (categoryType === "flag_bearer" && template.id === "flag_not_same_continent") {
          const continent = meta.continent;
          const sameContPeers = allEntities.filter(
             (e) => e.label !== label && e.id !== entity.id && e.metadata?.continent === continent
          );
          const diffContPeers = allEntities.filter(
             (e) => e.label !== label && e.id !== entity.id && e.metadata?.continent && e.metadata.continent !== continent
          );
          if (sameContPeers.length >= 2 && diffContPeers.length >= 1) {
             answerVal = seededShuffle(diffContPeers, rng)[0].label;
             const sameContLabels = seededShuffle(
                [...new Set(sameContPeers.map((e) => e.label).filter((l) => l !== answerVal && l !== label))],
                rng
             ).slice(0, 3);
             distractors = sameContLabels;
             const oddCont = diffContPeers.find((e) => e.label === answerVal)?.metadata?.continent || "another continent";
             explanationText = `${answerVal} is in ${oddCont}, while the other countries are all located in ${continent}.`;
             return {
                type: "definition",
                prompt: promptText,
                choices: seededShuffle([...new Set([...sameContLabels, answerVal])], rng),
                answer: answerVal,
                explanation: explanationText,
                imageUrl: undefined,
                suppress_image: true,
             };
          }
       }

       // bible_real_book: use fake book names as distractors
       if (template.id === "bible_real_book") {
          distractors = seededShuffle(FAKE_BIBLE_BOOKS, rng).slice(0, 3);
       }

       // bible_fake_book: answer is a fake book, distractors are real books
       if (template.id === "bible_fake_book") {
          const fakeBook = seededShuffle(FAKE_BIBLE_BOOKS, rng)[0];
          answerVal = fakeBook;
          distractors = seededShuffle(
             allEntities.filter((e) => e.label !== label).map((e) => e.label),
             rng,
          ).slice(0, 3);
          explanationText = `"${fakeBook}" is not a real book of the Bible.`;
       }

       // Handle template-based True/False questions
       if (template.isTrueFalse) {
          const isTrue = Math.floor(rng() * 2) === 0;
          let tfPrompt = promptText;
          let tfAnswer = isTrue ? "True" : "False";
          if (!isTrue) {
             // Generate a false statement by picking a wrong value from distractors or peers
             if (template.id === "bible_tf_testament") {
                const wrongTestament = meta.testament === "Old" ? "New" : "Old";
                tfPrompt = tfPrompt.replace(new RegExp(meta.testament, "gi"), wrongTestament);
             } else if (template.id === "bible_tf_canonical_order") {
                const wrongNext = seededShuffle(
                   allEntities.filter((e) => e.label !== label && e.label !== meta.next_book).map((e) => e.label),
                   rng
                )[0] || "Genesis";
                if (meta.next_book) {
                   tfPrompt = tfPrompt.replace(new RegExp(meta.next_book, "gi"), wrongNext);
                }
             }
          }
          return {
             type: "definition",
             prompt: tfPrompt,
             choices: ["True", "False"],
             answer: tfAnswer,
             explanation: explanationText,
             imageUrl: entity.metadata?.image || undefined,
             imageUrls: entity.metadata?.images || undefined,
          };
       }

       if (categoryType === "flag_bearer" && template.id === "flag_identify") {
          return {
             type: "definition",
             prompt: promptText,
             choices: seededShuffle([answerVal, ...distractors], rng),
             answer: answerVal,
             explanation: explanationText,
             imageUrl: entity.metadata?.flag_code ? String(entity.metadata.flag_code).toLowerCase() : undefined,
          };
       }

       const validEntityImages = Array.isArray(entity.metadata?.images) ? entity.metadata.images.filter(Boolean) : [];
       const chosenEntityImage = validEntityImages.length > 0
          ? validEntityImages[Math.floor(rng() * validEntityImages.length)]
          : (entity.metadata?.image && typeof entity.metadata.image === "string" && entity.metadata.image.trim() !== "" ? entity.metadata.image : undefined);

       return {
          type: "definition",
          prompt: promptText,
          choices: seededShuffle([answerVal, ...distractors], rng),
          answer: answerVal,
          explanation: explanationText,
          imageUrl: entity.metadata?.flag_code ? String(entity.metadata.flag_code).toLowerCase() : chosenEntityImage,
          imageUrls: validEntityImages.length > 0 ? validEntityImages : undefined,
       };
   }

   // Localized Key Selection & Peer Filtering
   const availableKeys = Object.keys(meta).filter((k) => !SKIP_KEYS.has(k));
   if (availableKeys.length === 0) {
      const distractors = seededShuffle(
         allEntities.filter((e) => e.label !== label).map((e) => e.label),
         rng,
      ).slice(0, 3);
      const choices = seededShuffle(
         [...new Set([label, ...distractors])].slice(0, 4),
         rng,
      );
      return {
         type: "definition",
         prompt: `Which of the following is "${label}"?`,
         choices,
         answer: label,
         explanation: `The entity described is "${label}".`,
      };
   }

   const shuffledKeys = seededShuffle(availableKeys, rng);
   let chosenKey = "";
   let validDistractorPool: any[] = [];

   // Find a key shared by at least 3 other entities
   for (const key of shuffledKeys) {
      const peers = allEntities.filter(
         (e) =>
            e.id !== entity.id &&
            e.metadata?.[key] !== undefined &&
            String(e.metadata[key]).trim() !== "",
      );
      if (peers.length >= 3) {
         chosenKey = key;
         validDistractorPool = peers;
         break;
      }
   }

   // Fallback: Relax constraint to first available key and use any peer
   if (!chosenKey) {
      chosenKey = availableKeys[0];
      validDistractorPool = allEntities.filter((e) => e.id !== entity.id);
   }

   const correctValueRaw = String(meta[chosenKey] ?? "");
   let correctValue = cleanVal(correctValueRaw);
   if (
      chosenKey === "definition" ||
      chosenKey === "meaning" ||
      chosenKey === "example" ||
      chosenKey === "example_template" ||
      chosenKey === "idiom_meaning"
   ) {
      correctValue = censorWord(correctValue, label);
   }
   const keyLabel = chosenKey.replace(/_/g, " ");

   // Determine if we should generate numeric distractors
   const isNum = isNumeric(correctValue);
   let distractors: string[] = [];

   if (isNum) {
      distractors = getNumericDistractors(correctValue, rng).slice(0, 5);
   }

   // If not numeric, or we couldn't generate at least 5 numeric distractors, get from peers
   if (distractors.length < 5) {
      const otherValues = validDistractorPool
         .map((e) => {
            let val = cleanVal(String(e.metadata?.[chosenKey] ?? ""));
            if (
               chosenKey === "definition" ||
               chosenKey === "meaning" ||
               chosenKey === "example" ||
               chosenKey === "example_template" ||
               chosenKey === "idiom_meaning"
            ) {
               val = censorWord(val, e.label);
            }
            return val;
         })
         .filter((v) => v && v !== correctValue);
      const uniqueOtherValues = [...new Set(otherValues)];

      const peerDistractors = seededShuffle(uniqueOtherValues, rng);
      for (const dist of peerDistractors) {
         if (!distractors.includes(dist)) {
            distractors.push(dist);
         }
         if (distractors.length >= 5) break;
      }

      // If still not enough, pad with otherValues (including non-unique) or general fallback
      if (distractors.length < 5) {
         const nonUniquePeers = seededShuffle(otherValues, rng);
         for (const dist of nonUniquePeers) {
            if (!distractors.includes(dist)) {
               distractors.push(dist);
            }
            if (distractors.length >= 5) break;
         }
      }

      // Final fallback padding (category-aware)
      while (distractors.length < 5) {
         distractors.push(`Option ${distractors.length + 1}`);
      }
   }

   const entitiesWithDifferentValue = validDistractorPool
      .filter(
         (e) =>
            cleanVal(String(e.metadata?.[chosenKey] ?? "")) !== correctValue,
      )
      .map((e) => e.label)
      .filter((l) => l);

   const metaKeys = Object.keys(meta).filter((k) => !SKIP_KEYS.has(k));
   const weights = variantWeights ?? DEFAULT_WEIGHTS;
   const assignedVariant =
      variantOverride !== undefined
         ? variantOverride
         : Math.floor(rng() * weights.length);
   const tryOrder = buildVariantTryOrder(assignedVariant, weights);

   for (const v of tryOrder) {
      let q: any = null;

      // ── Variant 0: Forward ──────────────────────────────────
      if (v === 0 || distractors.length < 1) {
         const prompt = formatQuestionPrompt(
            0,
            label,
            chosenKey,
            correctValue,
            "",
            categoryType,
         );
         q = {
            type: "definition",
            prompt: prompt.prompt,
            choices: seededShuffle(
               [...new Set([correctValue, ...distractors])].slice(0, 4),
               rng,
            ),
            answer: correctValue,
            explanation: `"${label}" has a ${keyLabel} of "${correctValue}".`,
         };
         return q;
      }

      // ── Variant 1: Reverse ──────────────────────────────────
      if (v === 1 && entitiesWithDifferentValue.length >= 3) {
         const prompt = formatQuestionPrompt(
            1,
            label,
            chosenKey,
            correctValue,
            "",
            categoryType,
         );
         q = {
            type: "definition",
            prompt: prompt.prompt,
            choices: seededShuffle(
               [
                  ...new Set([
                     label,
                     ...seededShuffle(entitiesWithDifferentValue, rng),
                  ]),
               ].slice(0, 4),
               rng,
            ),
            answer: label,
            explanation: `"${label}" is the one with a ${keyLabel} of "${correctValue}".`,
         };
         return q;
      }

      // ── Variant 2: Odd one out ─────────────────────────────
      if (v === 2 && distractors.length >= 1) {
         const valueCounts = new Map<
            string,
            { count: number; labels: string[] }
         >();
         for (const e of allEntities) {
            if (e.id === entity?.id) continue;
            const val = cleanVal(String(e.metadata?.[chosenKey] ?? ""));
            if (!val) continue;
            if (!valueCounts.has(val))
               valueCounts.set(val, { count: 0, labels: [] });
            const entry = valueCounts.get(val)!;
            entry.count++;
            entry.labels.push(e.label);
         }
         const shared = Array.from(valueCounts.entries())
            .filter(
               ([val, info]) =>
                  val !== correctValue &&
                  info.count >= 3 &&
                  info.labels.length >= 3,
            )
            .sort(() => rng() - 0.5);
         if (shared.length > 0) {
            const [sharedValue, info] = shared[0];
            const cleanKeyLabel = keyLabel === "group" ? "field" : keyLabel;
            q = {
               type: "definition",
               prompt: `Which of these options does not share the same ${cleanKeyLabel} as the others?`,
               choices: seededShuffle(
                  [
                     ...new Set([
                        ...seededShuffle(info.labels, rng).slice(0, 3),
                        label,
                     ]),
                  ].slice(0, 4),
                  rng,
               ),
               answer: label,
               subPrompt: `The others are associated with the ${cleanKeyLabel} "${sharedValue}".`,
               explanation: `"${label}" is the odd one out — the others are in the ${cleanKeyLabel} "${sharedValue}".`,
            };
            return q;
         }
      }

      // ── Variant 3: True/False ─────────────────────────────
      if (v === 3 && distractors.length >= 1) {
         const isTrue = Math.floor(rng() * 2) === 0;
         const displayedValue = isTrue ? correctValue : distractors[0];
         const prompt = formatQuestionPrompt(
            3,
            label,
            chosenKey,
            correctValue,
            displayedValue,
            categoryType,
         );
         q = {
            type: "definition",
            prompt: prompt.prompt,
            choices: ["True", "False"],
            answer: isTrue ? "True" : "False",
            explanation: isTrue
               ? `"${label}" indeed has a ${keyLabel} of "${correctValue}".`
               : `"${label}" does not have a ${keyLabel} of "${displayedValue}" — its actual ${keyLabel} is "${correctValue}".`,
         };
         return q;
      }

      // ── Variant 4: Single-clue (What am I?) ────────────────
      if (
         v === 4 &&
         metaKeys.length >= 1 &&
         entitiesWithDifferentValue.length >= 3
      ) {
         const priorityKeys = [
            "definition",
            "meaning",
            "contrast",
            "formula",
            "achievement",
         ];
         let chosenClueKey = priorityKeys.find((k) => metaKeys.includes(k));
         if (!chosenClueKey) {
            chosenClueKey = seededShuffle(metaKeys, rng)[0];
         }

         const clueValRaw = String(meta[chosenClueKey] ?? "");
         let clueVal = clueValRaw;
         if (
            chosenClueKey === "definition" ||
            chosenClueKey === "meaning" ||
            chosenClueKey === "example" ||
            chosenClueKey === "example_template" ||
            chosenClueKey === "idiom_meaning"
         ) {
            clueVal = censorWord(clueVal, label);
         }
         const cLabel = chosenClueKey.replace(/_/g, " ").trim();
         const capitalizedClueLabel =
            cLabel.charAt(0).toUpperCase() + cLabel.slice(1);

         const isWordMatch =
            categoryType.includes("english") ||
            categoryType.includes("language") ||
            categoryType.includes("vocab");

         let promptText = "";
         if (chosenClueKey === "definition" || chosenClueKey === "meaning") {
            promptText = isWordMatch
               ? `Which word matches this definition:\n"${clueVal}"`
               : `Identify the match for this definition:\n"${clueVal}"`;
         } else {
            promptText = isWordMatch
               ? `Find the word that fits this clue:\n• ${capitalizedClueLabel}: ${clueVal}`
               : `Identify the match that fits this clue:\n• ${capitalizedClueLabel}: ${clueVal}`;
         }

         q = {
            type: "definition",
            prompt: promptText,
            choices: seededShuffle(
               [
                  ...new Set([
                     label,
                     ...seededShuffle(entitiesWithDifferentValue, rng),
                  ]),
               ].slice(0, 4),
               rng,
            ),
            answer: label,
            explanation: `"${label}" matches the clue (${cLabel}: "${clueVal}").`,
         };
         return q;
      }

      // ── Variant 5: Correct the error (TEMPORARILY DISABLED) ──
      if (v === 5 && false && distractors.length >= 1) {
         const wrongValue = distractors[0];
         const otherDistractors = distractors.filter((d) => d !== wrongValue);
         if (otherDistractors.length >= 3) {
            const prompt = formatQuestionPrompt(
               5,
               label,
               chosenKey,
               correctValue,
               wrongValue,
               categoryType,
            );
            q = {
               type: "definition",
               prompt: prompt.prompt,
               choices: seededShuffle(
                  [...new Set([correctValue, ...otherDistractors])].slice(0, 4),
                  rng,
               ),
               answer: correctValue,
               explanation: `"${label}" actually has a ${keyLabel} of "${correctValue}", not "${wrongValue}".`,
            };
            return q;
         }
      }

      // ── Variant 6: Tag Match (TEMPORARILY DISABLED) ───────
      if (v === 6 && false && entity.tags?.length > 0) {
         const allTags = [
            ...new Set(allEntities.flatMap((e: any) => e.tags || [])),
         ];
         const myTags: string[] = entity.tags;
         const otherTags = allTags.filter((t: string) => !myTags.includes(t));
         if (otherTags.length >= 3) {
            const tagCounts = new Map<string, number>();
            for (const e of allEntities) {
               for (const t of e.tags || []) {
                  tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
               }
            }
            const sortedTags = seededShuffle([...myTags], rng).sort(
               (a, b) => (tagCounts.get(a) || 0) - (tagCounts.get(b) || 0),
            );
            const chosenTag = sortedTags[0];
            const tagDistractors = seededShuffle(otherTags, rng).slice(0, 3);
            q = {
               type: "definition",
               prompt: `Which category best fits "${label}"?`,
               choices: seededShuffle([chosenTag, ...tagDistractors], rng),
               answer: chosenTag,
               explanation: `"${label}" belongs to the "${chosenTag}" category.`,
            };
            return q;
         }
      }

      // ── Variant 7: Compare (Numeric) ─────────────────────
      if (v === 7 && isNum) {
         const validPeers = allEntities.filter(
            (e: any) =>
               e.id !== entity.id &&
               e.metadata?.[chosenKey] !== undefined &&
               isNumeric(String(e.metadata[chosenKey])),
         );
         if (validPeers.length >= 1) {
            const peer = seededShuffle(validPeers, rng)[0];
            const sanitize = (val: string) =>
               val.replace(/[$,%\s]/g, "").replace(/,/g, "");
            const peerNum = parseFloat(
               sanitize(String(peer.metadata[chosenKey])),
            );
            const correctNum = parseFloat(sanitize(correctValue));
            if (
               !isNaN(correctNum) &&
               !isNaN(peerNum) &&
               correctNum !== peerNum
            ) {
               const isHigher = rng() > 0.5;
               const winner = isHigher
                  ? correctNum > peerNum
                     ? label
                     : peer.label
                  : correctNum < peerNum
                    ? label
                    : peer.label;
               const loser = winner === label ? peer.label : label;
               const winnerVal =
                  winner === label
                     ? correctValue
                     : String(peer.metadata[chosenKey] ?? "");
               const loserVal =
                  loser === label
                     ? correctValue
                     : String(peer.metadata[chosenKey] ?? "");
               q = {
                  type: "definition",
                  prompt: isHigher
                     ? `Which has a higher ${keyLabel}: "${label}" or "${peer.label}"?`
                     : `Which has a lower ${keyLabel}: "${label}" or "${peer.label}"?`,
                  choices: seededShuffle([label, peer.label], rng),
                  answer: winner,
                  explanation: `"${winner}" has a ${keyLabel} of ${winnerVal}, while "${loser}" has ${loserVal}.`,
               };
               return q;
            }
         }
      }

      // ── Variant 8: Timeline ──────────────────────────────
      if (v === 8 && isNum) {
         const k = chosenKey.toLowerCase();
         const isTime =
            k.includes("year") ||
            k.includes("date") ||
            k.includes("founded") ||
            k.includes("released") ||
            k.includes("created") ||
            k.includes("acquired");
         if (isTime) {
            const sanitize = (val: string) =>
               val.replace(/[$,%\s]/g, "").replace(/,/g, "");
            const candidates: { label: string; value: number }[] = [];
            for (const e of allEntities) {
               const raw = String(e.metadata?.[chosenKey] ?? "");
               const num = parseFloat(sanitize(raw));
               if (!isNaN(num)) {
                  candidates.push({ label: e.label, value: num });
               }
            }
            if (candidates.length >= 4) {
               candidates.sort((a, b) => a.value - b.value);
               const askEarliest = rng() > 0.5;
               const answer = askEarliest
                  ? candidates[0]
                  : candidates[candidates.length - 1];
               const timelineDistractors = seededShuffle(
                  candidates.filter((c) => c.label !== answer.label),
                  rng,
               )
                  .slice(0, 3)
                  .map((c) => c.label);
               q = {
                  type: "definition",
                  prompt: askEarliest
                     ? `Which of these happened earliest (${keyLabel})?`
                     : `Which of these happened most recently (${keyLabel})?`,
                  choices: seededShuffle(
                     [answer.label, ...timelineDistractors],
                     rng,
                  ),
                  answer: answer.label,
                  explanation: `"${answer.label}" is the ${askEarliest ? "earliest" : "most recent"} (${keyLabel}: ${answer.value}).`,
               };
               return q;
            }
         }
      }
   }
   const fallbackQ = formatQuestionPrompt(
      0,
      label,
      chosenKey,
      correctValue,
      "",
      categoryType,
   );
   return {
      type: "definition",
      prompt: fallbackQ.prompt,
      choices: seededShuffle(
         [...new Set([correctValue, ...distractors])].slice(0, 4),
         rng,
      ),
      answer: correctValue,
      explanation: `"${label}" has a ${keyLabel} of "${correctValue}".`,
   };
}

function cryptoRandom(): number {
   const buf = new Uint32Array(1);
   crypto.getRandomValues(buf);
   return buf[0] / 4294967296;
}

/** Unbiased Fisher-Yates shuffle using crypto randomness. */
function cryptoShuffle<T>(arr: T[]): T[] {
   return seededShuffle(arr, cryptoRandom);
}

function resolveHandcraftedQuestion(hq: any, rng: () => number): any {
   let finalPrompt = hq.prompt;
   let finalAnswer = hq.answer;
   let finalChoices = hq.choices || [];
   let finalExplanation = hq.explanation;
   let finalImageUrl = hq.image_url;

   // If variations exist, resolve a variation
   if (hq.variations && Array.isArray(hq.variations) && hq.variations.length > 0) {
      const varIdx = Math.floor(rng() * hq.variations.length);
      const variation = hq.variations[varIdx];
      if (variation) {
         if (variation.params) {
            for (const [k, v] of Object.entries(variation.params)) {
               finalPrompt = finalPrompt.replace(new RegExp(`\\$\\{${k}\\}`, "g"), String(v));
               if (finalExplanation) {
                  finalExplanation = finalExplanation.replace(new RegExp(`\\$\\{${k}\\}`, "g"), String(v));
               }
            }
         }
         if (variation.answer) finalAnswer = variation.answer;
         if (variation.choices) finalChoices = variation.choices;
         if (variation.explanation) finalExplanation = variation.explanation;
         if (variation.image_url) finalImageUrl = variation.image_url;
      }
   }

   // Normalize: trim + dedupe so stray whitespace never yields broken/duplicate options
   const answerStr = String(finalAnswer ?? "").trim();
   const cleanedChoices: string[] = Array.from(
      new Set(
         (Array.isArray(finalChoices) ? finalChoices : [])
            .map((c: unknown) => String(c ?? "").trim())
            .filter(Boolean),
      ),
   );
   finalAnswer = answerStr;

   // Keep True/False in natural order
   const isTrueFalse =
      cleanedChoices.length === 2 && cleanedChoices.includes("True") && cleanedChoices.includes("False");

   let shuffledFinalChoices: string[];
   if (isTrueFalse) {
      shuffledFinalChoices = ["True", "False"];
   } else {
      // Limit to 4 options (correct + 3 wrong), then shuffle with unbiased crypto randomness.
      // Questions are persisted once per match, so both players still see the same order.
      const wrongChoices = cleanedChoices.filter((c) => c !== answerStr);
      const chosenWrong = cryptoShuffle(wrongChoices).slice(0, Math.min(3, wrongChoices.length));
      shuffledFinalChoices = cryptoShuffle([answerStr, ...chosenWrong]);
   }

   const resolvedType =
      typeof hq?.question_type === "string" && hq.question_type.trim().length > 0
         ? hq.question_type.trim()
         : "definition";

   return {
      type: resolvedType,
      id: hq.id,
      prompt: finalPrompt,
      choices: shuffledFinalChoices,
      answer: finalAnswer,
      explanation: finalExplanation,
      ...(resolvedType.startsWith("english_") ||
         resolvedType.startsWith("math_") ||
         resolvedType.startsWith("adv_math_") ||
         resolvedType.startsWith("cs_") ||
         isRetentionSuiteArchetype(resolvedType)
         ? { preserveCase: true }
         : {}),
      ...(typeof hq?.difficulty === "number" ? { difficulty: hq.difficulty } : {}),
      ...(finalImageUrl ? { imageUrl: finalImageUrl } : {}),
   };
}

// ── Main handler ─────────────────────────────────────────────

serve(async (req) => {
   if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
   }

   try {
      const {
         matchId,
         category,
         seed: clientSeed,
         count: clientCount,
         userId: clientUserId,
         excludeQuestionIds: rawExcludeIds,
         excludeEntityIds: rawExcludeEntityIds,
         excludePrompts: rawExcludePrompts,
         excludeConceptKeys: rawExcludeConceptKeys,
         weakArchetypes: rawWeakArchetypes,
         isPrefetch: rawIsPrefetch,
      } = await req.json();
      const isPrefetch = rawIsPrefetch === true;
      const targetQuestionCount = typeof clientCount === "number" && clientCount > 0 ? Math.min(clientCount, 70) : 7;
      const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const clientExcludeIds: string[] = Array.isArray(rawExcludeIds)
         ? rawExcludeIds.filter((id: unknown) => typeof id === "string" && UUID_RX.test(id)).slice(0, 300)
         : [];
      const clientExcludeEntityIds: string[] = Array.isArray(rawExcludeEntityIds)
         ? rawExcludeEntityIds.filter((id: unknown) => typeof id === "string" && UUID_RX.test(id)).slice(0, 300)
         : [];
      const clientExcludeEntitySet = new Set<string>(clientExcludeEntityIds);
      const clientExcludePromptSet = new Set<string>(
         Array.isArray(rawExcludePrompts)
            ? rawExcludePrompts
                 .filter((p: unknown): p is string => typeof p === "string" && p.trim().length > 0)
                 .map((p: string) => p.trim().toLowerCase().replace(/\s+/g, " "))
                 .slice(0, 160)
            : [],
      );
      const clientExcludeConceptSet = new Set<string>(
         Array.isArray(rawExcludeConceptKeys)
            ? rawExcludeConceptKeys
                 .filter((k: unknown): k is string => typeof k === "string" && k.trim().length > 0 && k.trim().length <= 120)
                 .map((k: string) => k.trim().toLowerCase())
                 .slice(0, 200)
            : [],
      );
      const clientWeakArchetypes: string[] = Array.isArray(rawWeakArchetypes)
         ? rawWeakArchetypes
              .filter((a: unknown): a is string => typeof a === "string" && a.startsWith("english_"))
              .slice(0, 6)
         : [];

      if (!matchId || !category) {
         return new Response(
            JSON.stringify({ error: "matchId and category are required" }),
            {
               status: 400,
               headers: { ...corsHeaders, "Content-Type": "application/json" },
            },
         );
      }

      const seed = clientSeed || `${matchId}-${category}`;
      const logPrefix = `[generate-match-questions]`;

      console.log(
         `${logPrefix} Starting for match=${matchId} category=${category} seed=${seed}`,
      );

      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);

      // Idempotency check
      console.log(`${logPrefix} Checking existing match ${matchId}`);
      const { data: existing } = await supabaseClient
         .from("wordup_matches")
         .select(
            "questions, encryption_key, player1_id, player2_id, is_bot_match",
         )
         .eq("id", matchId)
         .single();

      if (existing?.questions && existing?.encryption_key) {
         return new Response(JSON.stringify({ matchId, cached: true }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
         });
      }

      // Gather player IDs to exclude/deprioritize seen entities
      const playerIds: string[] = [];
      if (existing?.player1_id) playerIds.push(existing.player1_id);
      if (existing?.player2_id && !existing.is_bot_match) {
         playerIds.push(existing.player2_id);
      }

      // Prefetched / pre-insert matches (bot prefetch, marathon) have no match row yet.
      // Accept the caller's userId only if it matches the verified JWT, so history is
      // still excluded + recorded and back-to-back matches don't repeat questions.
      if (playerIds.length === 0 && typeof clientUserId === "string" && UUID_RX.test(clientUserId)) {
         try {
            const jwt = (req.headers.get("Authorization") || "").replace(/Bearer /i, "").trim();
            if (jwt) {
               const { data: authData } = await supabaseClient.auth.getUser(jwt);
               if (authData?.user?.id === clientUserId) {
                  playerIds.push(clientUserId);
               }
            }
         } catch (e: any) {
            console.warn(`${logPrefix} Could not verify caller userId:`, e?.message);
         }
      }

       // Fetch category profile ratings and compute target difficulty
       let targetDifficulty = 3;
       let categoryRating = 600;
       try {
          const ratingResults = await Promise.all(
             playerIds.map((uid: string) =>
                supabaseClient.rpc("get_category_profile_rating", {
                   p_user_id: uid,
                   p_category: category,
                })
             )
          );
          const ratings = ratingResults
             .filter((r) => !r.error)
             .map((r) => Number(r.data ?? 600));
          categoryRating = ratings.length > 0 ? Math.min(...ratings) : 600;
           if (categoryRating < 700) targetDifficulty = 1;
          else if (categoryRating < 1100) targetDifficulty = 2;
          else if (categoryRating < 1400) targetDifficulty = 3;
          else if (categoryRating < 1700) targetDifficulty = 4;
          else targetDifficulty = 5;
       } catch {
          targetDifficulty = 3;
       }
        console.log(
           `${logPrefix} Category rating=${categoryRating} → target difficulty=${targetDifficulty}`,
        );

        const config = await fetchQuestionConfigFromDB(category, supabaseClient);
        const isMathCategory =
           category === "maths" || category === "advanced_maths" || category === "math_fundamentals";
        const isChemistryCategory =
           category === "chemistry" || category === "element_arena" || category === "periodic_table";
        const isPhysicsCategoryTop = category === "physics";
        const isLogosCategory = category === "logos";
        const isComputersCategory = category === "computers";
        const isMythologyCategory = category === "mythology";
        const isAnatomyCategory = category === "anatomy";
        const isCountryShapesCategory = category === "country_shapes";
        const isSignsSymbolsCategory = category === "signs_symbols";
        const isEmojiBlitzCategory = category === "emoji_blitz";
        const isColorEyeCategory = category === "color_eye";
        const isFootballKitsCategory = category === "football_kits";
        const isLandmarksCategory = category === "landmarks";
        const isAnimalsCategory = category === "animals";
        const isRetentionSuiteCat = isRetentionSuiteCategory(category);
        const isVisualEasyCategory =
           isCountryShapesCategory ||
           isSignsSymbolsCategory ||
           isEmojiBlitzCategory ||
           isColorEyeCategory ||
           isFootballKitsCategory ||
           isLandmarksCategory ||
           isAnimalsCategory;
        const isDedicatedProceduralCategory =
           category === "english_language" ||
           category === "english_fundamentals" ||
           isMathCategory ||
           isChemistryCategory ||
           isPhysicsCategoryTop ||
           isLogosCategory ||
           isComputersCategory ||
           isMythologyCategory ||
           isAnatomyCategory ||
           isVisualEasyCategory ||
           isRetentionSuiteCat;
        const skipUnusedEntityFetch =
           isDedicatedProceduralCategory && config.proceduralWeight >= 1.0;

        // ── Entity fetch: unseen-first with progressive widening ──
        const COMFORT_LIMIT = 80;
        const STRETCH_LIMIT = 40;
        const MIN_ENTITY_POOL = 20;

        let comfortEntities: any[] = [];
        let stretchEntities: any[] = [];

        if (skipUnusedEntityFetch) {
           console.log(
              `${logPrefix} Skipping entity RPC for pure-procedural category="${category}" (proceduralWeight=${config.proceduralWeight})`,
           );
        } else {
           // Helper: fetch entities with explicit 6-arg RPC params, wrapped for resilience
           const fetchEntities = async (params: EntityRpcParams): Promise<any[]> => {
              try {
                 const { data, error } = await supabaseClient.rpc("get_wordup_entities_v2", params);
                 if (error) {
                    console.warn(`${logPrefix} Entity RPC error:`, error.message);
                    return [];
                 }
                 return data || [];
              } catch (e: any) {
                 console.warn(`${logPrefix} Entity RPC exception:`, e.message);
                 return [];
              }
           };

           const widened = await fetchEntityPoolWithWidening({
              category,
              playerIds,
              targetDifficulty,
              targetQuestionCount,
              comfortLimit: COMFORT_LIMIT,
              stretchLimit: STRETCH_LIMIT,
              minEntityPool: MIN_ENTITY_POOL,
              fetchEntities,
              log: (msg) => console.log(`${logPrefix} ${msg}`),
           });
           comfortEntities = widened.comfortEntities;
           stretchEntities = widened.stretchEntities;
        }

       // Mark each entity with its bucket origin for seen-count tracking and normalize continent metadata
       const NORTH_AMERICA_CODES = new Set(["us", "ca", "mx", "cu", "jm", "ht", "do", "gt", "hn", "sv", "ni", "cr", "pa", "bs", "bb", "bz"]);
       let entityList: any[] = [
          ...comfortEntities.map((e: any) => ({ ...e, _bucket: "comfort" })),
          ...stretchEntities.map((e: any) => ({ ...e, _bucket: "stretch" })),
       ].map((e: any) => {
          if (e.metadata?.continent && (e.metadata.continent === "Americas" || e.metadata.continent === "America")) {
             const flagCode = (e.metadata?.flag_code || "").toLowerCase();
             const cleanContinent = NORTH_AMERICA_CODES.has(flagCode) ? "North America" : "South America";
             return {
                ...e,
                metadata: {
                   ...e.metadata,
                   continent: cleanContinent,
                },
             };
          }
          return e;
       });

       // Guarantee Flag Bearer never runs with a starved entity pool even during DB outages
       if (category === "flag_bearer") {
          const minFlagPool = Math.min(48, Math.max(12, targetQuestionCount));
          if (entityList.length < minFlagPool) {
             const beforeCount = entityList.length;
             entityList = topUpFlagBearerEntities(
                entityList,
                minFlagPool,
                createSeededRandom(hashSeed(`${seed}-flag-topup`)),
             );
             console.warn(
                `${logPrefix} Flag Bearer entity pool was sparse (${beforeCount}), topped up to ${entityList.length} countries`,
             );
          }
       }

       console.log(
          `${logPrefix} Fetched ${entityList.length} total entities (${comfortEntities.length} comfort + ${stretchEntities.length} stretch) for category="${category}"`,
       );
       if (entityList.length > 0) {
          console.log(
             `${logPrefix} Entity sample:`,
             JSON.stringify(entityList.slice(0, 2)).substring(0, 300),
          );
       } else {
          console.warn(
             `${logPrefix} No entities returned from RPC — will fallback to procedural questions`,
          );
       }

        // Fetch active handcrafted questions with stats
       let handcraftedList: any[] = [];
       let userTopicSkill = 1500;
      try {
         // Fetch user skill for this topic (use minimum skill across players)
         try {
            const skillResults = await Promise.all(
               playerIds.map((uid: string) =>
                  supabaseClient.rpc("get_user_skill", {
                     p_user_id: uid,
                     p_topic_slug: category,
                  })
               )
            );
            const skills = skillResults
               .filter((r) => !r.error)
               .map((r) => Number(r.data ?? 1500));
            userTopicSkill = skills.length > 0 ? Math.min(...skills) : 1500;
         } catch {
            userTopicSkill = 1500;
         }

           // Compute difficulty range around target
           const MAX_SEEN_HISTORY_ROWS = 5000;

           // Step 1: Seen history scoped to THESE players only (works for solo/bot matches too).
           // Tracks how many players saw each question and when it was last seen (for LRU recycling).
           const seenMap = new Map<string, { users: Set<string>; lastSeen: number }>();
           if (playerIds.length >= 1) {
              try {
                 const { data: seenData } = await supabaseClient
                    .from("wordup_user_handcrafted_history")
                    .select("question_id, user_id, seen_at")
                    .in("user_id", playerIds)
                    .order("seen_at", { ascending: false })
                    .limit(MAX_SEEN_HISTORY_ROWS);

                 for (const row of seenData || []) {
                    const ts = row.seen_at ? new Date(row.seen_at).getTime() : 0;
                    const entry = seenMap.get(row.question_id) || { users: new Set<string>(), lastSeen: 0 };
                    entry.users.add(row.user_id);
                    entry.lastSeen = Math.max(entry.lastSeen, ts);
                    seenMap.set(row.question_id, entry);
                 }
              } catch (e: any) {
                 console.warn(`${logPrefix} Could not fetch seen history:`, e.message);
              }
           }
           const clientExcludeSet = new Set<string>(clientExcludeIds);
           console.log(
              `${logPrefix} Seen history: ${seenMap.size} questions for ${playerIds.length} player(s), ${clientExcludeSet.size} client-excluded`,
           );

           // Step 2: Fetch all active (unexpired) handcrafted + curated questions for the category
           let hcData: any[] | null = null;
           let hcError: any = null;
           const nowIso = new Date().toISOString();
           {
              const res = await supabaseClient
                 .from("wordup_handcrafted_questions")
                 .select(`
                    id,
                    prompt,
                    choices,
                    answer,
                    explanation,
                    variations,
                    image_url,
                    difficulty,
                    question_type,
                    stats:wordup_question_stats(difficulty_elo, topic_elo)
                 `)
                 .eq("category", category)
                 .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
                 .limit(3000);
              hcData = res.data;
              hcError = res.error;
           }
           if (hcError && String(hcError.message || "").includes("question_type")) {
              // Backward-compatible fallback if migration adding question_type hasn't run yet
              const resFallback = await supabaseClient
                 .from("wordup_handcrafted_questions")
                 .select(`
                    id,
                    prompt,
                    choices,
                    answer,
                    explanation,
                    variations,
                    image_url,
                    difficulty,
                    stats:wordup_question_stats(difficulty_elo, topic_elo)
                 `)
                 .eq("category", category)
                 .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
                 .limit(3000);
              hcData = resFallback.data;
              hcError = resFallback.error;
           }

          if (hcError) {
             console.warn(
                `${logPrefix} Error fetching handcrafted questions:`,
                hcError,
             );
          } else {
              const nowMs = Date.now();
              const clientExcludeIndex = new Map<string, number>();
              clientExcludeIds.forEach((id, idx) => {
                 if (!clientExcludeIndex.has(id)) clientExcludeIndex.set(id, idx);
              });
              const enriched = (hcData || []).map((hq: any) => {
                 const seen = seenMap.get(hq.id);
                 const clientExcluded = clientExcludeSet.has(hq.id);
                 const seenCount = seen ? seen.users.size : 0;
                 const difficulty = hq.difficulty ?? 3;
                 const stats = Array.isArray(hq.stats) ? hq.stats[0] : hq.stats;
                 const topicElo = stats?.topic_elo ?? 1500;
                 const diffScore = Math.abs(topicElo - userTopicSkill);
                 const difficultyProximity = Math.abs(difficulty - targetDifficulty);
                 // seenStatus: "none" = fresh for everyone, "some" = seen by a subset, "all" = seen by all
                 let seenStatus: "none" | "some" | "all" = "none";
                 if (clientExcluded || (seenCount > 0 && seenCount >= playerIds.length)) seenStatus = "all";
                 else if (seenCount > 0) seenStatus = "some";
                 return {
                    id: hq.id,
                    prompt: hq.prompt,
                    choices: hq.choices,
                    answer: hq.answer,
                    explanation: hq.explanation,
                    variations: hq.variations,
                    image_url: hq.image_url,
                    difficulty,
                    question_type: hq.question_type ?? null,
                    seenCount,
                    seenStatus,
                    clientExcluded,
                    clientExcludeOrder: clientExcludeIndex.get(hq.id) ?? Number.MAX_SAFE_INTEGER,
                    lastSeenAt: Math.max(seen?.lastSeen ?? 0, clientExcluded ? nowMs : 0),
                    diffScore,
                    topicElo,
                    difficultyProximity,
                 };
              });

              // Tiered ordering — the order of handcraftedList IS the pick priority:
              //   1. unseen         → shuffled within difficulty-proximity bands (fresh + unpredictable)
              //   2. seen-some      → least-recently-seen first (shuffled within 1h bands)
              //   3. seen-all       → least-recently-seen first (shuffled within 1h bands)
              //   4. excludedRecent → client-excluded IDs strictly last (least-recently-played first)
              const orderRng = createSeededRandom(hashSeed(`${seed}-hc-order`));
              const HOUR_MS = 3_600_000;
              const bandShuffle = (items: any[], bandOf: (q: any) => number) => {
                 const bands = new Map<number, any[]>();
                 for (const q of items) {
                    const b = bandOf(q);
                    if (!bands.has(b)) bands.set(b, []);
                    bands.get(b)!.push(q);
                 }
                 return [...bands.keys()]
                    .sort((a, b) => a - b)
                    .flatMap((b) => seededShuffle(bands.get(b)!, orderRng));
              };

              const isTierGatedProceduralCat = isDedicatedProceduralCategory;
              // Keep all tiers available so round-aware handcrafted picking can serve
              // crisp T1-T2 warm-ups on early rounds even for high-MMR players (no starvation).
              const eligibleEnriched = isTierGatedProceduralCat
                 ? enriched.filter((q: any) => {
                      const normPrompt = String(q.prompt || "")
                         .trim()
                         .toLowerCase()
                         .replace(/\s+/g, " ");
                      return !clientExcludePromptSet.has(normPrompt);
                   })
                 : enriched;

              const unseen = eligibleEnriched.filter((q: any) => !q.clientExcluded && q.seenStatus === "none");
              const seenSome = eligibleEnriched.filter((q: any) => !q.clientExcluded && q.seenStatus === "some");
              const seenAll = eligibleEnriched.filter((q: any) => !q.clientExcluded && q.seenStatus === "all");
              const excludedRecent = eligibleEnriched
                 .filter((q: any) => q.clientExcluded)
                 .sort((a: any, b: any) => b.clientExcludeOrder - a.clientExcludeOrder);

              handcraftedList = [
                 ...bandShuffle(unseen, (q) => (q.difficultyProximity <= 1 ? 0 : q.difficultyProximity)),
                 ...bandShuffle(seenSome, (q) => Math.floor(q.lastSeenAt / HOUR_MS)),
                 ...bandShuffle(seenAll, (q) => Math.floor(q.lastSeenAt / HOUR_MS)),
                 ...excludedRecent,
              ];
              console.log(
                 `${logPrefix} Handcrafted tiers: unseen=${unseen.length} seenSome=${seenSome.length} seenAll=${seenAll.length} excludedRecent=${excludedRecent.length}`,
              );
         }
      } catch (e: any) {
         console.warn(`${logPrefix} Handcrafted query exception:`, e.message);
      }
      console.log(
         `${logPrefix} Fetched ${handcraftedList.length} active handcrafted questions (user skill=${userTopicSkill})`,
      );

      // Fetch custom templates for this topic from DB (skip for pure-procedural English)
      let dbTemplatesList: any[] = [];
      const queryCategory = (category === "element_arena" || category === "periodic-table" || category === "periodic_table") ? "chemistry" : category;
      if (!skipUnusedEntityFetch) {
         try {
            const { data: qTemplates, error: qTemplatesError } = await supabaseClient
               .from("question_templates")
               .select(`
                  id,
                  answer_key,
                  required_keys,
                  prompts,
                  explanations,
                  topics!inner(slug)
               `)
               .eq("topics.slug", queryCategory);

            if (qTemplatesError) {
               console.warn(`${logPrefix} Error fetching question templates:`, qTemplatesError);
            } else {
               dbTemplatesList = (qTemplates || []).map((t: any) => ({
                  id: t.id,
                  category: category,
                  answerKey: t.answer_key,
                  requiredKeys: t.required_keys,
                  prompts: t.prompts,
                  explanations: t.explanations,
               }));
            }
         } catch (e: any) {
            console.warn(`${logPrefix} Question templates query exception:`, e.message);
         }
         console.log(
            `${logPrefix} Fetched ${dbTemplatesList.length} database question templates`,
         );
      }

      const matchRng = createSeededRandom(hashSeed(seed));
      // handcraftedList is already priority-ordered (unseen → least-recently-seen);
      // a flat shuffle here would push recently-seen questions back to the front.
      const shuffledHandcrafted = handcraftedList;
      let handcraftedCursor = 0;
      const usedHandcraftedIndices = new Set<number>();
      let sliceHandcraftedCount = 0;


      // Weighted variant selection from config
      const variantSequence = pickVariants(config.variantWeights, matchRng, targetQuestionCount);

      // Shuffle comfort entities first (priority), then stretch for variety,
      // keeping client-excluded entities at the very end so back-to-back games don't repeat.
      const comfortPool = entityList.filter((e: any) => e._bucket === "comfort" && !clientExcludeEntitySet.has(e.id));
      const stretchPool = entityList.filter((e: any) => e._bucket === "stretch" && !clientExcludeEntitySet.has(e.id));
      const excludedPool = entityList.filter((e: any) => clientExcludeEntitySet.has(e.id));
      const shuffledComfort = seededShuffle(comfortPool, matchRng);
      const shuffledStretch = seededShuffle(stretchPool, matchRng);
      const shuffledExcluded = seededShuffle(excludedPool, matchRng);
      const shuffledEntities = [...shuffledComfort, ...shuffledStretch, ...shuffledExcluded];
      let entityCursor = 0;

      const chosenEntities: any[] = [];
      const usedIds = new Set<string>();
      const questions: any[] = [];
      let matchSeenCount = 0;
      const MATCH_SEEN_CAP = category === "flag_bearer" ? 999 : 2;
      let difficulty1Count = 0;
      const DIFFICULTY1_CAP = category === "flag_bearer" ? 999 : 3;

      const isDifficulty1Capped = (e: any) =>
         (e.difficulty || 1) <= 1 && difficulty1Count >= DIFFICULTY1_CAP;

      // Returns the next unseen entity (total_seen === 0 and not client-excluded) from the pool
      const getNextUnseenEntity = (): any => {
         if (shuffledEntities.length === 0) return null;
         const startCursor = entityCursor;
         const total = shuffledEntities.length;
         for (let attempt = 0; attempt < total; attempt++) {
            const e = shuffledEntities[entityCursor % total];
            entityCursor++;
            if (!usedIds.has(e.id) && (e.total_seen || 0) === 0 && !clientExcludeEntitySet.has(e.id) && !isDifficulty1Capped(e)) {
               usedIds.add(e.id);
               return e;
            }
            if (entityCursor - startCursor >= total) break;
         }
         return null;
      };

      const getNextEntity = (): any => {
         if (shuffledEntities.length === 0) return null;
         const attempts = shuffledEntities.length * 2;
         for (let attempt = 0; attempt < attempts; attempt++) {
            const e = shuffledEntities[entityCursor % shuffledEntities.length];
            entityCursor++;
            if (!usedIds.has(e.id) && !isDifficulty1Capped(e)) {
               usedIds.add(e.id);
               return e;
            }
         }
         // Fallback: find ANY entity that has not been used in this match yet
         const unused = shuffledEntities.find((e) => !usedIds.has(e.id));
         if (unused) {
            usedIds.add(unused.id);
            return unused;
         }
         // If all entities in the database have been used, pick next by cursor
         const e = shuffledEntities[entityCursor % shuffledEntities.length];
         entityCursor++;
         return e;
      };

      const generatedPrompts = new Set<string>();
      const chosenHandcraftedIds: string[] = [];
      let englishSliceUsedArchetypes = new Set<string>();
      let englishLastArchetype: string | null = null;
      const englishUsedConceptKeys = new Set<string>();
      let mathSliceUsedArchetypes = new Set<string>();
      let mathLastArchetype: string | null = null;
      const mathUsedConceptKeys = new Set<string>();
      let directorSliceUsedArchetypes = new Set<string>();
      let directorLastArchetype: string | null = null;
      const directorUsedConceptKeys = new Set<string>();

      const isSoloOrBotMatch =
         isPrefetch || !existing || Boolean(existing.is_bot_match) || playerIds.length <= 1;
      const effectiveWeakArchetypes = isSoloOrBotMatch ? clientWeakArchetypes : [];

      for (let i = 0; i < targetQuestionCount; i++) {
         if (i > 0 && i % 7 === 0) {
            englishSliceUsedArchetypes = new Set<string>();
            mathSliceUsedArchetypes = new Set<string>();
            directorSliceUsedArchetypes = new Set<string>();
            sliceHandcraftedCount = 0;
         }
         const attempts = 5;
         let q: any = null;
         let chosenEntity: any = null;
         let hqChosen: any = null;
         let hqChosenIndex: number | null = null;

         for (let attempt = 0; attempt < attempts; attempt++) {
            const roundSeed = attempt === 0 ? `${seed}-${i}` : `${seed}-${i}-retry-${attempt}`;
            const roundRng = createSeededRandom(hashSeed(roundSeed));
            const variant = variantSequence[i] ?? 0;

            const baseWeave =
               config.handcraftedWeaveProbability ??
               (isDedicatedProceduralCategory ? 0.15 : 0.4);
            const hasAvailableHandcrafted =
               usedHandcraftedIndices.size < shuffledHandcrafted.length;
            const weaveProb = computeEffectiveWeaveProbability({
               baseWeave,
               isDedicatedProceduralCategory,
               targetDifficulty,
               roundIndex: i,
               handcraftedPickedInSlice: sliceHandcraftedCount,
               hasAvailableHandcrafted,
            });
            const roundPacingProfile =
               isComputersCategory || isRetentionSuiteCat ? "accessible" : "classic";

            // ── Mix Strategy: Weave unexpired handcrafted questions from DB ──
            // Handcrafted questions are round-tier-matched so early rounds stay snappy
            // and high-MMR players never starve out of curated handcrafted gems.
            if (hasAvailableHandcrafted && roundRng() < weaveProb) {
               const picked = pickRoundMatchedHandcrafted({
                  pool: shuffledHandcrafted,
                  usedIndices: usedHandcraftedIndices,
                  generatedPrompts,
                  targetDifficulty,
                  roundIndex: i,
                  pacingProfile: roundPacingProfile,
               });
               if (picked) {
                  q = resolveHandcraftedQuestion(picked.item, roundRng);
                  if (picked.item.seenStatus !== "none") {
                     matchSeenCount++;
                  }
                  chosenEntity = null;
                  hqChosen = picked.item;
                  hqChosenIndex = picked.index;
               }
            }

            // Procedural paths (if handcrafted didn't produce a question)
            if (!q) {
               if (isMathCategory) {
                  const combinedExcludePrompts = new Set<string>([
                     ...clientExcludePromptSet,
                     ...generatedPrompts,
                  ]);
                  const mathContext = {
                     targetDifficulty,
                     roundIndex: i,
                     totalRounds: targetQuestionCount,
                     category,
                     usedArchetypes: mathSliceUsedArchetypes,
                     lastArchetype: mathLastArchetype,
                     usedConceptKeys: mathUsedConceptKeys,
                     excludePrompts: combinedExcludePrompts,
                     excludeConceptKeys: clientExcludeConceptSet,
                     weakArchetypes: effectiveWeakArchetypes,
                  };
                  // When under seen cap, prefer unseen entities
                  chosenEntity = matchSeenCount < MATCH_SEEN_CAP
                     ? (entityList.length > 0 ? getNextUnseenEntity() || getNextEntity() : null)
                     : (entityList.length > 0 ? getNextEntity() : null);
                  q = generateMathsQuestion(
                     roundSeed,
                     chosenEntity,
                     entityList,
                     roundRng,
                     variant,
                     config.proceduralWeight,
                     mathContext,
                  );
                  if (q) {
                     if (chosenEntity?.id) {
                        usedIds.delete(chosenEntity.id);
                     }
                     chosenEntity = null;
                  } else if (chosenEntity) {
                     q = generateQuestion(
                        roundSeed,
                        chosenEntity,
                        entityList,
                        variant,
                        category,
                        config.variantWeights,
                        dbTemplatesList,
                     );
                  }
                  hqChosen = null;
               } else if (category === "english_language" || category === "english_fundamentals") {
                  const combinedExcludePrompts = new Set<string>([
                     ...clientExcludePromptSet,
                     ...generatedPrompts,
                  ]);
                  const englishContext = {
                     targetDifficulty,
                     roundIndex: i,
                     totalRounds: targetQuestionCount,
                     category,
                     usedArchetypes: englishSliceUsedArchetypes,
                     lastArchetype: englishLastArchetype,
                     usedConceptKeys: englishUsedConceptKeys,
                     excludePrompts: combinedExcludePrompts,
                     excludeConceptKeys: clientExcludeConceptSet,
                     weakArchetypes: effectiveWeakArchetypes,
                  };
                  chosenEntity = matchSeenCount < MATCH_SEEN_CAP
                     ? (entityList.length > 0 ? getNextUnseenEntity() || getNextEntity() : null)
                     : (entityList.length > 0 ? getNextEntity() : null);
                  q = generateEnglishQuestion(
                     roundSeed,
                     chosenEntity,
                     entityList,
                     roundRng,
                     variant,
                     config.proceduralWeight,
                     englishContext,
                  );
                  if (q) {
                     // Procedural question won — release the pre-allocated entity so we don't mark it seen!
                     if (chosenEntity?.id) {
                        usedIds.delete(chosenEntity.id);
                     }
                     chosenEntity = null;
                  } else if (chosenEntity) {
                     q = generateQuestion(
                        roundSeed,
                        chosenEntity,
                        entityList,
                        variant,
                        category,
                        config.variantWeights,
                        dbTemplatesList,
                     );
                  }
                  hqChosen = null;
               } else if (
                  isPhysicsCategoryTop ||
                  isChemistryCategory ||
                  isLogosCategory ||
                  isComputersCategory ||
                  isMythologyCategory ||
                  isAnatomyCategory ||
                  isVisualEasyCategory ||
                  isRetentionSuiteCat
               ) {
                  const combinedExcludePrompts = new Set<string>([
                     ...clientExcludePromptSet,
                     ...generatedPrompts,
                  ]);
                  const directorContext = {
                     targetDifficulty,
                     roundIndex: i,
                     totalRounds: targetQuestionCount,
                     category,
                     usedArchetypes: directorSliceUsedArchetypes,
                     lastArchetype: directorLastArchetype,
                     usedConceptKeys: directorUsedConceptKeys,
                     excludePrompts: combinedExcludePrompts,
                     excludeConceptKeys: clientExcludeConceptSet,
                     weakArchetypes: effectiveWeakArchetypes,
                  };
                  chosenEntity = matchSeenCount < MATCH_SEEN_CAP
                     ? (entityList.length > 0 ? getNextUnseenEntity() || getNextEntity() : null)
                     : (entityList.length > 0 ? getNextEntity() : null);
                  q = isChemistryCategory
                     ? generateChemistryQuestion(
                          roundSeed,
                          chosenEntity,
                          entityList,
                          roundRng,
                          variant,
                          config.proceduralWeight,
                          directorContext,
                       )
                     : isLogosCategory
                       ? generateLogosQuestion(
                            roundSeed,
                            chosenEntity,
                            entityList,
                            roundRng,
                            variant,
                            config.proceduralWeight,
                            directorContext,
                         )
                       : isComputersCategory
                         ? generateComputerScienceQuestion(
                              roundSeed,
                              chosenEntity,
                              entityList,
                              roundRng,
                              variant,
                              config.proceduralWeight,
                              directorContext,
                           )
                         : isMythologyCategory
                           ? generateMythologyQuestion(
                                roundSeed,
                                chosenEntity,
                                entityList,
                                roundRng,
                                variant,
                                config.proceduralWeight,
                                directorContext,
                             )
                           : isAnatomyCategory
                             ? generateAnatomyQuestion(
                                  roundSeed,
                                  chosenEntity,
                                  entityList,
                                  roundRng,
                                  variant,
                                  config.proceduralWeight,
                                  directorContext,
                               )
                             : isCountryShapesCategory
                               ? generateCountryShapesQuestion(
                                    roundSeed,
                                    chosenEntity,
                                    entityList,
                                    roundRng,
                                    variant,
                                    config.proceduralWeight,
                                    directorContext,
                                 )
                               : isSignsSymbolsCategory
                                 ? generateSignsSymbolsQuestion(
                                      roundSeed,
                                      chosenEntity,
                                      entityList,
                                      roundRng,
                                      variant,
                                      config.proceduralWeight,
                                      directorContext,
                                   )
                                 : isEmojiBlitzCategory
                                   ? generateEmojiBlitzQuestion(
                                        roundSeed,
                                        chosenEntity,
                                        entityList,
                                        roundRng,
                                        variant,
                                        config.proceduralWeight,
                                        directorContext,
                                     )
                                   : isColorEyeCategory
                                     ? generateColorEyeQuestion(
                                          roundSeed,
                                          chosenEntity,
                                          entityList,
                                          roundRng,
                                          variant,
                                          config.proceduralWeight,
                                          directorContext,
                                       )
                                     : isFootballKitsCategory
                                       ? generateFootballKitsQuestion(
                                            roundSeed,
                                            chosenEntity,
                                            entityList,
                                            roundRng,
                                            variant,
                                            config.proceduralWeight,
                                            directorContext,
                                         )
                                       : isLandmarksCategory
                                         ? generateLandmarksQuestion(
                                              roundSeed,
                                              chosenEntity,
                                              entityList,
                                              roundRng,
                                              variant,
                                              config.proceduralWeight,
                                              directorContext,
                                           )
                                         : isAnimalsCategory
                                           ? generateAnimalsQuestion(
                                                roundSeed,
                                                chosenEntity,
                                                entityList,
                                                roundRng,
                                                variant,
                                                config.proceduralWeight,
                                                directorContext,
                                             )
                                           : isRetentionSuiteCat
                                             ? generateRetentionSuiteQuestion(
                                                  category,
                                                  roundSeed,
                                                  chosenEntity,
                                                  entityList,
                                                  roundRng,
                                                  variant,
                                                  config.proceduralWeight,
                                                  directorContext,
                                               )
                                             : generatePhysicsQuestion(
                                                roundSeed,
                                                chosenEntity,
                                                entityList,
                                                roundRng,
                                                variant,
                                                config.proceduralWeight,
                                                directorContext,
                                             );
                  if (q) {
                     if (chosenEntity?.id) {
                        usedIds.delete(chosenEntity.id);
                     }
                     chosenEntity = null;
                  } else if (chosenEntity) {
                     q = generateQuestion(
                        roundSeed,
                        chosenEntity,
                        entityList,
                        variant,
                        category,
                        config.variantWeights,
                        dbTemplatesList,
                     );
                  }
                  hqChosen = null;
               } else {
                   // Standard entity-based procedural category logic
                   if (entityList.length === 0) {
                      const isWordCategory = category === "english_language" ||
                                             category === "english_fundamentals" ||
                                             category === "mixed" ||
                                             (typeof CATEGORY_SUPER_MAP !== 'undefined' && CATEGORY_SUPER_MAP[category] === "language_arts");
                      const isPhysicsCategory = category === "physics";

                      if (shuffledHandcrafted.length > 0) {
                         const isValidHq = (s: any) =>
                            s && s.prompt && s.choices && s.choices.length >= 2;
                         const fallbackHqPromptKey = (s: any) => {
                            const base = (s?.prompt || "").trim().toLowerCase();
                            return s?.image_url ? `${base}::${String(s.image_url).trim().toLowerCase()}` : base;
                         };
                         let fallbackHq: any = null;
                         for (let j = 0; j < shuffledHandcrafted.length; j++) {
                            const candidate = shuffledHandcrafted[(handcraftedCursor + j) % shuffledHandcrafted.length];
                            if (isValidHq(candidate) && !generatedPrompts.has(fallbackHqPromptKey(candidate))) {
                               fallbackHq = candidate;
                               handcraftedCursor = (handcraftedCursor + j + 1) % shuffledHandcrafted.length;
                               break;
                            }
                         }
                         if (fallbackHq) {
                            q = resolveHandcraftedQuestion(fallbackHq, roundRng);
                            if (fallbackHq.seenStatus !== "none") {
                               matchSeenCount++;
                            }
                            hqChosen = fallbackHq;
                         } else {
                            const englishFallbackCtx = {
                               targetDifficulty,
                               roundIndex: i,
                               totalRounds: targetQuestionCount,
                               category,
                               usedArchetypes: englishSliceUsedArchetypes,
                               lastArchetype: englishLastArchetype,
                               usedConceptKeys: englishUsedConceptKeys,
                               excludePrompts: new Set<string>([...clientExcludePromptSet, ...generatedPrompts]),
                            };
                            if (isPhysicsCategory) {
                               q = generatePhysicsQuestion(roundSeed, null, [], roundRng, variant, config.proceduralWeight);
                            } else if (isWordCategory) {
                               q = generateEnglishQuestion(roundSeed, null, [], roundRng, variant, config.proceduralWeight, englishFallbackCtx);
                            } else if (category === "flag_bearer") {
                               q = buildLowPoolFallbackQuestion(null, "flag_bearer", roundRng);
                            } else {
                               q = generateMathsQuestion(roundSeed, null, [], roundRng, variant, config.proceduralWeight, {
                                  targetDifficulty,
                                  roundIndex: i,
                                  totalRounds: targetQuestionCount,
                                  category: isMathCategory ? category : "maths",
                                  usedArchetypes: mathSliceUsedArchetypes,
                                  lastArchetype: mathLastArchetype,
                                  usedConceptKeys: mathUsedConceptKeys,
                                  excludePrompts: new Set<string>([...clientExcludePromptSet, ...generatedPrompts]),
                                  excludeConceptKeys: clientExcludeConceptSet,
                                  weakArchetypes: effectiveWeakArchetypes,
                               });
                            }
                            hqChosen = null;
                         }
                      } else {
                          const englishFallbackCtx = {
                             targetDifficulty,
                             roundIndex: i,
                             totalRounds: targetQuestionCount,
                             category,
                             usedArchetypes: englishSliceUsedArchetypes,
                             lastArchetype: englishLastArchetype,
                             usedConceptKeys: englishUsedConceptKeys,
                             excludePrompts: new Set<string>([...clientExcludePromptSet, ...generatedPrompts]),
                          };
                          if (isPhysicsCategory) {
                             q = generatePhysicsQuestion(roundSeed, null, [], roundRng, variant, config.proceduralWeight);
                          } else if (isWordCategory) {
                             q = generateEnglishQuestion(roundSeed, null, [], roundRng, variant, config.proceduralWeight, englishFallbackCtx);
                          } else if (category === "flag_bearer") {
                             q = buildLowPoolFallbackQuestion(null, "flag_bearer", roundRng);
                          } else {
                             q = generateMathsQuestion(roundSeed, null, [], roundRng, variant, config.proceduralWeight, {
                                targetDifficulty,
                                roundIndex: i,
                                totalRounds: targetQuestionCount,
                                category: isMathCategory ? category : "maths",
                                usedArchetypes: mathSliceUsedArchetypes,
                                lastArchetype: mathLastArchetype,
                                usedConceptKeys: mathUsedConceptKeys,
                                excludePrompts: new Set<string>([...clientExcludePromptSet, ...generatedPrompts]),
                                excludeConceptKeys: clientExcludeConceptSet,
                                weakArchetypes: effectiveWeakArchetypes,
                             });
                          }
                         hqChosen = null;
                      }
                      chosenEntity = null;
                  } else {
                     chosenEntity = matchSeenCount < MATCH_SEEN_CAP
                        ? getNextUnseenEntity() || getNextEntity()
                        : getNextEntity();
                     q = generateQuestion(
                        roundSeed,
                        chosenEntity,
                        entityList,
                        variant,
                        category,
                        config.variantWeights,
                        dbTemplatesList,
                     );
                     hqChosen = null;
                  }
               }
            }

            if (q) {
               const cleanedPrompt = q.prompt.trim().toLowerCase();
               const promptDedupKey = q.imageUrl
                  ? `${cleanedPrompt}::${String(q.imageUrl).trim().toLowerCase()}`
                  : Array.isArray(q.imageUrls) && q.imageUrls.length > 0
                    ? `${cleanedPrompt}::${q.imageUrls.join(",").toLowerCase()}`
                    : cleanedPrompt;
               // Allow duplicates only if we run out of unique entities to prevent infinite loops
                if (
                   !generatedPrompts.has(promptDedupKey) ||
                   (!isDedicatedProceduralCategory && shuffledEntities.length <= questions.length)
                ) {
                   generatedPrompts.add(promptDedupKey);
                   if (q.type && String(q.type).startsWith("english_")) {
                      englishSliceUsedArchetypes.add(q.type);
                      englishLastArchetype = q.type;
                   }
                   if (q.type && (String(q.type).startsWith("math_") || String(q.type).startsWith("adv_math_"))) {
                      mathSliceUsedArchetypes.add(q.type);
                      mathLastArchetype = q.type;
                   }
                   if (
                      q.type &&
                      (String(q.type).startsWith("chem_") ||
                         String(q.type).startsWith("phys_") ||
                         String(q.type).startsWith("logo_") ||
                         String(q.type).startsWith("cs_") ||
                         String(q.type).startsWith("myth_") ||
                         String(q.type).startsWith("anat_") ||
                         String(q.type).startsWith("map_") ||
                         String(q.type).startsWith("sign_") ||
                         String(q.type).startsWith("emoji_") ||
                         String(q.type).startsWith("color_") ||
                         String(q.type).startsWith("kit_") ||
                         String(q.type).startsWith("landmark_") ||
                         String(q.type).startsWith("animal_") ||
                         isRetentionSuiteArchetype(String(q.type)))
                   ) {
                      directorSliceUsedArchetypes.add(q.type);
                      directorLastArchetype = q.type;
                   }
                   if (q.conceptKey) {
                      englishUsedConceptKeys.add(String(q.conceptKey));
                      mathUsedConceptKeys.add(String(q.conceptKey));
                      directorUsedConceptKeys.add(String(q.conceptKey));
                   }
                   if (chosenEntity) {
                      if (chosenEntity.id && UUID_RX.test(chosenEntity.id) && !q.entityId) {
                         q.entityId = chosenEntity.id;
                      }
                      // Track seen count for entities
                      if ((chosenEntity.total_seen || 0) > 0 || clientExcludeEntitySet.has(chosenEntity.id)) {
                         matchSeenCount++;
                      }
                      // Track difficulty 1 usage for cap
                      if ((chosenEntity.difficulty || 1) <= 1) {
                         difficulty1Count++;
                      }
                      chosenEntities.push(chosenEntity);
                   }
                  if (hqChosen && hqChosen.id) {
                     chosenHandcraftedIds.push(hqChosen.id);
                  }
                  if (hqChosenIndex !== null) {
                     usedHandcraftedIndices.add(hqChosenIndex);
                     sliceHandcraftedCount++;
                  }
                  break;
               } else {
                  // Revert entity mapping and seen count for duplicate prompts
                  if (chosenEntity) {
                     usedIds.delete(chosenEntity.id);
                     if ((chosenEntity.total_seen || 0) > 0 || clientExcludeEntitySet.has(chosenEntity.id)) {
                        matchSeenCount = Math.max(0, matchSeenCount - 1);
                     }
                  }
                  if (hqChosen && hqChosen.seenStatus !== "none") {
                     matchSeenCount = Math.max(0, matchSeenCount - 1);
                  }
                  q = null;
                  hqChosen = null;
                  hqChosenIndex = null;
               }
            }
         }

         if (q) {
            questions.push(q);
            console.log(
               `${logPrefix} Round ${i}: question generated successfully (prompt="${q.prompt}")`,
            );
         } else {
            console.warn(`${logPrefix} Round ${i}: failed to generate any unique question — generating fallback`);
            const fallbackSeed = `${seed}-${i}-emergency-fallback`;
            if (category === "english_language" || category === "english_fundamentals") {
               const fallbackRng = createSeededRandom(hashSeed(fallbackSeed));
               const fallbackEnglish = generateEnglishQuestion(
                  fallbackSeed,
                  null,
                  [],
                  fallbackRng,
                  0,
                  1.0,
                  {
                     targetDifficulty,
                     roundIndex: i,
                     totalRounds: targetQuestionCount,
                     category,
                     usedArchetypes: englishSliceUsedArchetypes,
                     lastArchetype: englishLastArchetype,
                     usedConceptKeys: englishUsedConceptKeys,
                     excludePrompts: generatedPrompts,
                     excludeConceptKeys: clientExcludeConceptSet,
                     weakArchetypes: effectiveWeakArchetypes,
                  },
               );
               if (fallbackEnglish) {
                  englishSliceUsedArchetypes.add(fallbackEnglish.type);
                  englishLastArchetype = fallbackEnglish.type;
                  englishUsedConceptKeys.add(fallbackEnglish.conceptKey);
                  questions.push(fallbackEnglish);
                  continue;
               }
            } else if (isMathCategory) {
               const fallbackRng = createSeededRandom(hashSeed(fallbackSeed));
               const fallbackMath = generateMathsQuestion(
                  fallbackSeed,
                  null,
                  [],
                  fallbackRng,
                  0,
                  1.0,
                  {
                     targetDifficulty,
                     roundIndex: i,
                     totalRounds: targetQuestionCount,
                     category,
                     usedArchetypes: mathSliceUsedArchetypes,
                     lastArchetype: mathLastArchetype,
                     usedConceptKeys: mathUsedConceptKeys,
                     excludePrompts: generatedPrompts,
                     excludeConceptKeys: clientExcludeConceptSet,
                     weakArchetypes: effectiveWeakArchetypes,
                  },
               );
               if (fallbackMath) {
                  mathSliceUsedArchetypes.add(fallbackMath.type);
                  mathLastArchetype = fallbackMath.type;
                  mathUsedConceptKeys.add(fallbackMath.conceptKey);
                  questions.push(fallbackMath);
                  continue;
               }
            } else if (isVisualEasyCategory || isRetentionSuiteCat) {
               const fallbackRng = createSeededRandom(hashSeed(fallbackSeed));
               const fbCtx = {
                  targetDifficulty,
                  roundIndex: i,
                  totalRounds: targetQuestionCount,
                  category,
                  usedArchetypes: directorSliceUsedArchetypes,
                  lastArchetype: directorLastArchetype,
                  usedConceptKeys: directorUsedConceptKeys,
                  excludePrompts: generatedPrompts,
                  excludeConceptKeys: clientExcludeConceptSet,
                  weakArchetypes: effectiveWeakArchetypes,
               };
               const fbVisual = isRetentionSuiteCat
                  ? generateRetentionSuiteQuestion(category, fallbackSeed, null, [], fallbackRng, 0, 1.0, fbCtx)
                  : isCountryShapesCategory
                    ? generateCountryShapesQuestion(fallbackSeed, null, [], fallbackRng, 0, 1.0, fbCtx)
                    : isSignsSymbolsCategory
                      ? generateSignsSymbolsQuestion(fallbackSeed, null, [], fallbackRng, 0, 1.0, fbCtx)
                      : isEmojiBlitzCategory
                        ? generateEmojiBlitzQuestion(fallbackSeed, null, [], fallbackRng, 0, 1.0, fbCtx)
                        : isColorEyeCategory
                          ? generateColorEyeQuestion(fallbackSeed, null, [], fallbackRng, 0, 1.0, fbCtx)
                          : isFootballKitsCategory
                            ? generateFootballKitsQuestion(fallbackSeed, null, [], fallbackRng, 0, 1.0, fbCtx)
                            : isLandmarksCategory
                              ? generateLandmarksQuestion(fallbackSeed, null, [], fallbackRng, 0, 1.0, fbCtx)
                              : generateAnimalsQuestion(fallbackSeed, null, [], fallbackRng, 0, 1.0, fbCtx);
               if (fbVisual) {
                  directorSliceUsedArchetypes.add(fbVisual.type);
                  directorLastArchetype = fbVisual.type;
                  if (fbVisual.conceptKey) directorUsedConceptKeys.add(fbVisual.conceptKey);
                  questions.push(fbVisual);
                  continue;
               }
            }
            let categoryDefaultEntity = { label: "General Topic", metadata: {} };
            if (category === "chemistry") {
               categoryDefaultEntity = { label: "Hydrogen", metadata: { symbol: "H", atomic_number: "1" } };
            } else if (category === "bible_books" || category === "bible_characters" || category.includes("bible")) {
               categoryDefaultEntity = { label: "Genesis", metadata: { testament: "Old", author: "Moses" } };
            } else if (category === "flag_bearer") {
               categoryDefaultEntity = { label: "Nigeria", metadata: { flag_code: "ng", continent: "Africa" } };
            }

            const emergencyEntity = shuffledEntities[i % Math.max(1, shuffledEntities.length)] || categoryDefaultEntity;
            const fallbackQuestion = generateQuestion(
               fallbackSeed,
               emergencyEntity,
               entityList.length > 0 ? entityList : [emergencyEntity],
               0,
               category,
               config.variantWeights,
               dbTemplatesList,
            );
            questions.push(fallbackQuestion);
         }
      }

      console.log(`${logPrefix} Generated ${questions.length} questions total (seen in match: ${matchSeenCount}/${MATCH_SEEN_CAP} cap)`);
      console.log(
         `${logPrefix} Chosen entities:`,
         chosenEntities.filter(Boolean).map((e: any) => `${e.label} (seen:${e.total_seen || 0})`),
      );

      // Encrypt and persist
      const plaintext = JSON.stringify(questions);
      console.log(
         `${logPrefix} Plaintext payload length: ${plaintext.length} chars`,
      );
      const encryptionKey = await generateSecureSessionKey();
      console.log(
         `${logPrefix} Encryption key generated (${encryptionKey.length} chars)`,
      );
      const encryptedQuestions = await encryptPayload(plaintext, encryptionKey);
      console.log(
         `${logPrefix} Payload encrypted (${encryptedQuestions.length} chars)`,
      );

      console.log(
         `${logPrefix} Updating wordup_matches ${matchId} with questions and encryption_key`,
      );
      const { error: updateError } = await supabaseClient
         .from("wordup_matches")
         .update({
            questions: encryptedQuestions,
            encryption_key: encryptionKey,
         })
         .eq("id", matchId)
         .is("questions", null);

      if (updateError) {
         console.error(`${logPrefix} DB update error:`, updateError);
         console.log(
            `${logPrefix} Falling back to wordup_match_payloads insert`,
         );
         const { error: payloadError } = await supabaseClient
            .from("wordup_match_payloads")
            .insert({
               match_id: matchId,
               encrypted_payload: encryptedQuestions,
            });
         if (payloadError) {
            throw new Error(`Failed to store payload: ${payloadError.message}`);
         }
         console.log(`${logPrefix} Payload stored in wordup_match_payloads`);
      } else {
         console.log(`${logPrefix} Match updated successfully`);

         // Log the chosen entities in the user history table for tracking (skip for unplayed prefetches)
         const validChosenEntityIds = chosenEntities
            .filter((e) => e && typeof e.id === "string" && UUID_RX.test(e.id))
            .map((e) => e.id);

         if (!isPrefetch && validChosenEntityIds.length > 0 && playerIds.length > 0) {
            console.log(
               `${logPrefix} Recording entity history for ${playerIds.length} user(s)`,
            );
            const { error: historyError } = await supabaseClient.rpc(
               "record_user_entities_seen",
               {
                  p_user_ids: playerIds,
                  p_entity_ids: validChosenEntityIds,
               },
            );

            if (historyError) {
               console.error(
                  `${logPrefix} Failed to record entity history:`,
                  historyError,
               );
            } else {
               console.log(`${logPrefix} Entity history recorded`);
            }
         }

         // Log the chosen handcrafted questions in the user history table for tracking (skip for unplayed prefetches)
         if (!isPrefetch && chosenHandcraftedIds.length > 0 && playerIds.length > 0) {
            console.log(
               `${logPrefix} Recording handcrafted history for ${playerIds.length} user(s)`,
            );
            const { error: hcHistoryError } = await supabaseClient.rpc(
               "record_user_handcrafted_seen",
               {
                  p_user_ids: playerIds,
                  p_question_ids: chosenHandcraftedIds,
               },
            );

            if (hcHistoryError) {
               console.error(
                  `${logPrefix} Failed to record handcrafted history:`,
                  hcHistoryError,
               );
            } else {
               console.log(`${logPrefix} Handcrafted history recorded`);
            }
         }
      }

      const chosenConceptKeys = Array.from(
         new Set(
            questions
               .map((item: any) => (typeof item?.conceptKey === "string" ? item.conceptKey.trim() : ""))
               .filter(Boolean),
         ),
      );

      console.log(`${logPrefix} Returning success response`);
      return new Response(
         JSON.stringify({
            matchId,
            encryptedQuestions,
            encryptionKey,
            questionCount: questions.length,
            chosenHandcraftedIds,
            chosenEntityIds: chosenEntities
               .filter((e) => e && typeof e.id === "string" && UUID_RX.test(e.id))
               .map((e) => e.id),
            chosenConceptKeys,
         }),
         { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
   } catch (err: any) {
      console.error("[generate-match-questions] Error:", err);
      return new Response(
         JSON.stringify({ error: err.message || "Internal error" }),
         {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
         },
      );
   }
});
