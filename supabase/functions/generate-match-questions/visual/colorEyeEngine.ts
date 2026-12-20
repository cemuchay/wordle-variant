// Pure-TS 6-Archetype Procedural Color & Optical Eye Match Director
// 100% zero-reading visual arcade: swatches, odd-shade-out grids, color mixing, and Stroop ink traps.

import {
   finalizeChoices,
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";
import {
   COLOR_MIXES,
   COLOR_SHADES,
   COMPLEMENTARY_PAIRS,
   STROOP_PALETTE,
   type ColorShadeEntry,
} from "./colorEyeCatalog.ts";

export type ColorEyeArchetype =
   | "color_name_shade"
   | "color_reverse_grid"
   | "color_odd_tile"
   | "color_mix"
   | "color_stroop_trap"
   | "color_complement";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function stripHash(hex: string): string {
   return hex.replace(/^#/, "").toUpperCase();
}

function shadesForTier(tier: ProceduralTier): ColorShadeEntry[] {
   const maxT = Math.min(4, tier + 1);
   const narrowed = COLOR_SHADES.filter((c) => c.tier <= maxT);
   return narrowed.length >= 8 ? narrowed : [...COLOR_SHADES];
}

function hslToHex(h: number, s: number, l: number): string {
   const hue = ((h % 360) + 360) % 360;
   const sat = Math.max(0, Math.min(100, s)) / 100;
   const lig = Math.max(0, Math.min(100, l)) / 100;
   const c = (1 - Math.abs(2 * lig - 1)) * sat;
   const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
   const m = lig - c / 2;
   let r = 0, g = 0, b = 0;
   if (hue < 60) [r, g, b] = [c, x, 0];
   else if (hue < 120) [r, g, b] = [x, c, 0];
   else if (hue < 180) [r, g, b] = [0, c, x];
   else if (hue < 240) [r, g, b] = [0, x, c];
   else if (hue < 300) [r, g, b] = [x, 0, c];
   else [r, g, b] = [c, 0, x];
   const toHex = (v: number) =>
      Math.round((v + m) * 255)
         .toString(16)
         .padStart(2, "0")
         .toUpperCase();
   return `${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// ── 1. color_name_shade (Glossy swatch → 4 shade names) ──────
const colorNameShadeSpec: ArchetypeSpec<"color_name_shade"> = {
   id: "color_name_shade",
   weight: 2.7,
   generate(tier, rng) {
      const pool = shadesForTier(tier);
      const target = pick(pool, rng);
      // Avoid picking two super-near colors from the same family at Tier 1; include one close rival at Tier 3+
      const sameFam = seededShuffle(
         pool.filter((c) => c.family === target.family && c.id !== target.id),
         rng,
      );
      const diffFam = seededShuffle(
         pool.filter((c) => c.family !== target.family && c.id !== target.id),
         rng,
      );
      const distractors: ColorShadeEntry[] = [];
      if (tier >= 2 && sameFam.length > 0) {
         distractors.push(sameFam[0]);
      }
      for (const c of diffFam) {
         if (distractors.length >= 3) break;
         distractors.push(c);
      }
      const choices = finalizeChoices(target.name, distractors.map((d) => d.name), rng);
      if (!choices) return null;
      return {
         prompt: "Name this color shade:",
         choices,
         answer: target.name,
         imageUrl: `swatch:solid:${stripHash(target.hex)}`,
         explanation: `${target.name} (${target.hex}) — ${target.hint}`,
         conceptKey: `col:shade:${target.id}`,
      };
   },
};

// ── 2. color_reverse_grid (Shade name → 2×2 glossy color swatch grid) ─
const colorReverseGridSpec: ArchetypeSpec<"color_reverse_grid"> = {
   id: "color_reverse_grid",
   weight: 2.8,
   generate(tier, rng) {
      const pool = shadesForTier(tier);
      const target = pick(pool, rng);
      const sameFam = seededShuffle(
         pool.filter((c) => c.family === target.family && c.id !== target.id),
         rng,
      );
      const diffFam = seededShuffle(
         pool.filter((c) => c.family !== target.family && c.id !== target.id),
         rng,
      );
      const rivals: ColorShadeEntry[] = [];
      if (tier >= 2 && sameFam.length > 0) rivals.push(sameFam[0]);
      for (const c of diffFam) {
         if (rivals.length >= 3) break;
         rivals.push(c);
      }
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: `Tap the "${target.name}" swatch:`,
         choices: candidates.map((c) => c.name),
         imageUrls: candidates.map((c) => `swatch:solid:${stripHash(c.hex)}`),
         answer: target.name,
         explanation: `${target.name} (${target.hex}) — ${target.hint}`,
         conceptKey: `col:grid:${target.id}`,
      };
   },
};

// ── 3. color_odd_tile (2×2 optical eye test — spot the 1 different shade!) ─
const TILE_LABELS = ["Tile A", "Tile B", "Tile C", "Tile D"] as const;

const colorOddTileSpec: ArchetypeSpec<"color_odd_tile"> = {
   id: "color_odd_tile",
   weight: 2.4,
   generate(tier, rng) {
      const baseHue = Math.floor(rng() * 36) * 10;
      const baseSat = 62 + Math.floor(rng() * 24);
      const baseLig = 44 + Math.floor(rng() * 14);

      // Step delta tightens cleanly with tier so Tier 1 is fun & fast and Tier 5 tests designer eyes!
      const ligDelta = tier === 1 ? 18 : tier === 2 ? 14 : tier === 3 ? 11 : tier === 4 ? 8.5 : 7;
      const hueDelta = tier === 1 ? 22 : tier === 2 ? 15 : tier === 3 ? 10 : 7;
      const dir = rng() < 0.5 ? 1 : -1;
      const useHueShift = rng() < 0.4;

      const baseHex = hslToHex(baseHue, baseSat, baseLig);
      const oddHex = useHueShift
         ? hslToHex(baseHue + dir * hueDelta, baseSat, baseLig + (dir > 0 ? 4 : -4))
         : hslToHex(baseHue, baseSat, baseLig + dir * ligDelta);

      const oddIdx = Math.floor(rng() * 4);
      const imageUrls = TILE_LABELS.map((_, idx) =>
         `swatch:solid:${idx === oddIdx ? oddHex : baseHex}`,
      );
      const answer = TILE_LABELS[oddIdx];
      return {
         prompt: "Tap the ONE tile with a different shade!",
         choices: [...TILE_LABELS],
         imageUrls,
         answer,
         explanation: `${answer} (#${oddHex}) differs subtly from the other three tiles (#${baseHex}).`,
         conceptKey: `col:odd:${baseHue}:${tier}:${oddIdx}`,
      };
   },
};

// ── 4. color_mix (Overlapping Venn circles → blended color) ──
const colorMixSpec: ArchetypeSpec<"color_mix"> = {
   id: "color_mix",
   weight: 2.0,
   generate(tier, rng) {
      const pool = COLOR_MIXES.filter((m) => m.tier <= Math.max(1, tier));
      const target = pick(pool.length > 0 ? pool : COLOR_MIXES, rng);
      const prompt = target.mode === "light"
         ? "What color do these two LIGHT beams mix into?"
         : "What color do these two paints mix into?";
      const choices = finalizeChoices(target.result, [...target.distractors], rng);
      if (!choices) return null;
      return {
         prompt,
         choices,
         answer: target.result,
         imageUrl: `swatch:mix:${stripHash(target.hexA)}:${stripHash(target.hexB)}:${target.mode}`,
         explanation: target.explanation,
         conceptKey: `col:mix:${target.id}`,
      };
   },
};

// ── 5. color_stroop_trap (Classic Stroop visual reflex!) ─────
const colorStroopTrapSpec: ArchetypeSpec<"color_stroop_trap"> = {
   id: "color_stroop_trap",
   weight: 2.3,
   generate(_tier, rng) {
      const inkColor = pick(STROOP_PALETTE, rng);
      const wordColor = pick(
         STROOP_PALETTE.filter((c) => c.name !== inkColor.name),
         rng,
      );
      const otherDistractors = seededShuffle(
         STROOP_PALETTE.filter((c) => c.name !== inkColor.name && c.name !== wordColor.name),
         rng,
      )
         .slice(0, 2)
         .map((c) => c.name);

      const choices = finalizeChoices(inkColor.name, [wordColor.name, ...otherDistractors], rng);
      if (!choices) return null;
      return {
         prompt: "Tap the INK COLOR (ignore the word!):",
         choices,
         answer: inkColor.name,
         imageUrl: `swatch:stroop:${wordColor.name.toUpperCase()}:${stripHash(inkColor.hex)}`,
         explanation: `The word says "${wordColor.name.toUpperCase()}", but it is printed in ${inkColor.name} ink!`,
         conceptKey: `col:stroop:${wordColor.name}:${inkColor.name}`,
      };
   },
};

// ── 6. color_complement (Opposite color on the color wheel) ──
const colorComplementSpec: ArchetypeSpec<"color_complement"> = {
   id: "color_complement",
   weight: 1.2,
   minTier: 2,
   generate(tier, rng) {
      const pool = COMPLEMENTARY_PAIRS.filter((p) => p.tier <= tier);
      const target = pick(pool.length > 0 ? pool : COMPLEMENTARY_PAIRS, rng);
      const distractors = seededShuffle(
         STROOP_PALETTE.map((c) => c.name).filter(
            (n) => n.toLowerCase() !== target.opp.toLowerCase() && n.toLowerCase() !== target.name.toLowerCase(),
         ),
         rng,
      ).slice(0, 3);
      const choices = finalizeChoices(target.opp, distractors, rng);
      if (!choices) return null;
      return {
         prompt: "Which color sits directly opposite on the color wheel?",
         choices,
         answer: target.opp,
         imageUrl: `swatch:comp:${stripHash(target.hex)}`,
         explanation: `${target.name} and ${target.opp} are complementary colors sitting 180° apart on the color wheel.`,
         conceptKey: `col:comp:${target.name}`,
      };
   },
};

export const COLOR_EYE_ARCHETYPES: readonly ArchetypeSpec<ColorEyeArchetype>[] = [
   colorNameShadeSpec,
   colorReverseGridSpec,
   colorOddTileSpec,
   colorMixSpec,
   colorStroopTrapSpec,
   colorComplementSpec,
];

export function generateColorEyeRound(
   rng: () => number,
   ctx: ProceduralMatchContext = {},
): ProceduralQuestion<ColorEyeArchetype> {
   return runMatchDirectorRound(COLOR_EYE_ARCHETYPES, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateColorEyeMatch(
   seed: string,
   count = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ProceduralQuestion<ColorEyeArchetype>[] {
   return runMatchDirectorMatch(seed, count, COLOR_EYE_ARCHETYPES, ctx, {
      defaultPreserveCase: true,
   });
}
