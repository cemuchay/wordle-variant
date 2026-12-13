// Pure TypeScript Logo Brand catalog types & token helpers.
// Shared between Edge Function procedural logo engine and client <LogoMark>.

export type LogoTier = 1 | 2 | 3 | 4 | 5;

export type LogoSector =
   | "Tech & Apps"
   | "Automotive"
   | "Sportswear & Fashion"
   | "Food & Drink"
   | "Gaming & Media"
   | "Finance & Retail"
   | "Social & AI"
   | "Aviation & Energy";

export interface LogoSvgLayer {
   /** SVG path `d` string */
   d: string;
   /** Optional per-layer hex fill (defaults to brand `primaryHex`) */
   fill?: string;
   /** Optional fill-rule */
   fillRule?: "evenodd" | "nonzero";
}

export interface BrandLogoEntry {
   /** Opaque anti-cheat token ID (e.g. "b001") — never leaks brand name in URLs or DOM */
   id: string;
   /** Official display brand name */
   name: string;
   /** Difficulty tier 1 (ubiquitous) .. 5 (enthusiast) */
   tier: LogoTier;
   /** Industry sector for same-sector visual distractors */
   sector: LogoSector;
   /** Founding country */
   country: string;
   /** Founding year */
   foundedYear: number;
   /** Parent company/group if owned by a distinct parent (e.g. Instagram -> Meta) */
   parentCompany?: string;
   /** Official signature brand hex color (without or with #, normalized with #) */
   primaryHex: string;
   /** Preferred contrast background for standard display ("light" | "dark") */
   bgHint: "light" | "dark";
   /** ViewBox string (default "0 0 24 24") */
   viewBox?: string;
   /** One or more vector path layers */
   layers: LogoSvgLayer[];
   /** True when the emblem is pure symbol/icon without spelling out the brand name */
   symbolOnly: boolean;
   /** Optional curated visual/sector rival IDs */
   similarIds?: string[];
   /** Concise design/symbolism story fact for logo_meaning_story & micro-explanations */
   storyFact: string;
   /** Short human label for signature brand color (for explanations) */
   colorName: string;
}

export interface ParsedLogoToken {
   id: string;
   mode: "normal" | "mono" | "tint";
   tintHex?: string;
}

export function isLogoMediaToken(value?: string | null): boolean {
   return typeof value === "string" && value.startsWith("logo:");
}

export function buildLogoToken(
   id: string,
   mode: "normal" | "mono" | "tint" = "normal",
   tintHex?: string,
): string {
   if (mode === "mono") return `logo:${id}:mono`;
   if (mode === "tint" && tintHex) {
      const clean = tintHex.startsWith("#") ? tintHex : `#${tintHex}`;
      return `logo:${id}:tint:${clean}`;
   }
   return `logo:${id}`;
}

export function parseLogoToken(token?: string | null): ParsedLogoToken | null {
   if (!token || !token.startsWith("logo:")) return null;
   const parts = token.split(":");
   const id = parts[1]?.trim();
   if (!id) return null;
   if (parts[2] === "mono") {
      return { id, mode: "mono" };
   }
   if (parts[2] === "tint" && parts[3]) {
      const raw = parts[3].trim();
      const tintHex = /^#?[0-9a-fA-F]{3,6}$/.test(raw)
         ? raw.startsWith("#")
            ? raw
            : `#${raw}`
         : undefined;
      return { id, mode: "tint", tintHex };
   }
   return { id, mode: "normal" };
}
