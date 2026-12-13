import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
   BRAND_LOGOS,
   getBrandLogoById,
} from "../../supabase/functions/generate-match-questions/logos/brandCatalog.ts";
import {
   buildLogoToken,
   parseLogoToken,
} from "../../supabase/functions/generate-match-questions/logos/brandTypes.ts";
import {
   generateLogoMatch,
   LOGO_ARCHETYPE_SPECS,
} from "../../supabase/functions/generate-match-questions/logos/engine.ts";
import LogoMark from "../wordup/shared/LogoMark";
import { postProcessQuestions } from "../utils/wordupQuestionPostProcessor";
import { QUESTION_DURATION } from "../constants/wordup";
import { CATEGORIES } from "../wordup/shared/constants";
import { CATEGORY_STYLE_MAP } from "../wordup/shared/categorySelectConstants";

describe("Wave 2: Logos Visual SVG Engine & Anti-Cheat Brand Catalog", () => {
   it("bundles >= 150 verified symbol-only brands with opaque anti-cheat IDs and valid SVG paths", () => {
      expect(BRAND_LOGOS.length).toBeGreaterThanOrEqual(150);
      const ids = new Set<string>();
      const names = new Set<string>();
      for (const b of BRAND_LOGOS) {
         expect(b.id).toMatch(/^b\d{3,}$/);
         expect(ids.has(b.id)).toBe(false);
         ids.add(b.id);
         expect(names.has(b.name.toLowerCase())).toBe(false);
         names.add(b.name.toLowerCase());
         expect(b.layers.length).toBeGreaterThanOrEqual(1);
         for (const layer of b.layers) {
            expect(layer.d.length).toBeGreaterThan(8);
         }
         expect(b.primaryHex).toMatch(/^#[0-9a-fA-F]{6}$/);
         // Anti-cheat check: opaque ID must never contain brand name
         expect(b.id.toLowerCase()).not.toContain(b.name.toLowerCase().slice(0, 4));
      }
      expect(CATEGORIES.find((c) => c.id === "logos")?.name).toBe("Logos");
      expect(CATEGORY_STYLE_MAP.logos?.svg).toContain("<svg");
   });

   it("passes 7,000-question Logos fuzz sweep (T1-T5) covering all 8 archetypes with 0% back-to-back repeats", () => {
      const seenArchetypes = new Set<string>();

      for (const tier of [1, 2, 3, 4, 5] as const) {
         for (let m = 0; m < 200; m++) {
            const match = generateLogoMatch(`logos-fuzz-t${tier}-${m}`, 7, {
               targetDifficulty: tier,
               category: "logos",
            });
            expect(match).toHaveLength(7);

            for (let i = 0; i < match.length; i++) {
               const q = match[i];
               seenArchetypes.add(q.type);
               expect(q.type.startsWith("logo_")).toBe(true);
               expect(q.choices).toHaveLength(4);
               expect(new Set(q.choices.map((c) => c.toLowerCase())).size).toBe(4);
               expect(q.choices).toContain(q.answer);
               expect(QUESTION_DURATION[q.type]).toBe(10);
               if (i > 0) expect(q.type).not.toBe(match[i - 1].type);

               // Visual contract: either single imageUrl OR 4-item imageUrls grid
               if (q.imageUrls) {
                  expect(q.imageUrls).toHaveLength(4);
                  for (const tok of q.imageUrls) {
                     const parsed = parseLogoToken(tok);
                     expect(parsed).not.toBeNull();
                     expect(getBrandLogoById(parsed!.id)).toBeDefined();
                  }
               } else {
                  expect(q.imageUrl).toBeDefined();
                  const parsed = parseLogoToken(q.imageUrl);
                  expect(parsed).not.toBeNull();
                  expect(getBrandLogoById(parsed!.id)).toBeDefined();
               }
            }
         }
      }

      expect(seenArchetypes.size).toBe(LOGO_ARCHETYPE_SPECS.length);
   }, 25000);

   it("renders LogoMark cleanly in normal, monochrome silhouette, and color-tint modes without leaking brand names", () => {
      const apple = getBrandLogoById("b001");
      expect(apple?.name).toBe("Apple");

      const normalHtml = renderToStaticMarkup(
         React.createElement(LogoMark, { token: buildLogoToken("b001", "normal") }),
      );
      expect(normalHtml).toContain('data-testid="logo-mark"');
      expect(normalHtml).toContain('data-logo-mode="normal"');
      expect(normalHtml).toContain("<svg");
      expect(normalHtml.toLowerCase()).not.toContain("apple");

      const monoHtml = renderToStaticMarkup(
         React.createElement(LogoMark, { token: buildLogoToken("b001", "mono") }),
      );
      expect(monoHtml).toContain('data-logo-mode="mono"');
      expect(monoHtml).toContain("#F8FAFC");

      const tintHtml = renderToStaticMarkup(
         React.createElement(LogoMark, { token: buildLogoToken("b012", "tint", "#E11D48") }),
      );
      expect(tintHtml).toContain('data-logo-mode="tint"');
      expect(tintHtml).toContain("#E11D48");
   });

   it("preserves and index-aligns imageUrls through postProcessQuestions for 2x2 logo grids", () => {
      const match = generateLogoMatch("postprocess-grid-seed", 21, {
         category: "logos",
         targetDifficulty: 3,
      });
      const gridQuestions = match.filter(
         (q) => q.type === "logo_reverse_grid" || q.type === "logo_color_trap",
      );
      expect(gridQuestions.length).toBeGreaterThan(0);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const processed = postProcessQuestions(match as any[], "logos");
      for (let i = 0; i < match.length; i++) {
         const orig = match[i];
         const out = processed[i];
         if (orig.imageUrls && orig.imageUrls.length > 0) {
            expect(out.imageUrls).toEqual(orig.imageUrls);
            expect(out.imageUrls).toHaveLength(4);
         } else {
            expect(out.imageUrls).toBeUndefined();
         }
      }
   });

   it("verifies 157 Logos SQL migration mirror parity and 100% unique showcase prompts (40 rows)", () => {
      const sqlA = fs.readFileSync(
         path.resolve(process.cwd(), "sql_scripts/157_add_logos_topic.sql"),
         "utf8",
      );
      const sqlB = fs.readFileSync(
         path.resolve(process.cwd(), "supabase/migrations/20261215100000_add_logos_topic.sql"),
         "utf8",
      );
      expect(sqlA).toBe(sqlB);

      const rowRe = /\('logos',\s*'((?:[^']|'')*)',\s*ARRAY\[/g;
      const prompts: string[] = [];
      let m: RegExpExecArray | null;
      while ((m = rowRe.exec(sqlA)) !== null) {
         prompts.push(m[1]);
      }
      expect(prompts).toHaveLength(40);
      expect(new Set(prompts).size).toBe(40);
   });
});
