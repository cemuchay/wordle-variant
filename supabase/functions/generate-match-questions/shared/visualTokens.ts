// Shared opaque visual media token helpers (zero Deno-only globals).
// Tokens render at 0ms from bundled vector/procedural components, work 100% offline,
// and never expose human-readable answer text in image URLs.

export const LOCAL_VISUAL_TOKEN_PREFIXES = [
   "logo:",
   "map:",
   "sign:",
   "emoji:",
   "swatch:",
   "kit:",
   "landmark:",
   "animal:",
   "space:",
   "dino:",
   "play:",
   "hero:",
   "car:",
   "card:",
] as const;

export type LocalVisualTokenPrefix = (typeof LOCAL_VISUAL_TOKEN_PREFIXES)[number];

export function isLocalVisualToken(value: string | undefined | null): boolean {
   if (!value || typeof value !== "string") return false;
   if (value.startsWith("data:")) return true;
   for (const prefix of LOCAL_VISUAL_TOKEN_PREFIXES) {
      if (value.startsWith(prefix)) return true;
   }
   return false;
}

export function isMapMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("map:"));
}

export function isSignMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("sign:"));
}

export function isEmojiMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("emoji:"));
}

export function isSwatchMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("swatch:"));
}

export function isKitMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("kit:"));
}

export function isLandmarkMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("landmark:"));
}

export function isAnimalMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("animal:"));
}

export function isSpaceMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("space:"));
}

export function isDinoMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("dino:"));
}

export function isPlayMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("play:"));
}

export function isHeroMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("hero:"));
}

export function isCarMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("car:"));
}

export function isCardMediaToken(value: string | undefined | null): boolean {
   return Boolean(value && value.startsWith("card:"));
}
