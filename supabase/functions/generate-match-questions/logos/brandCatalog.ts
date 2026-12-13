// Pure-TS brand logo catalog placeholder (populated with 160 authentic SVG marks in Wave 2).
import type { BrandLogoEntry } from "./brandTypes.ts";

export const BRAND_LOGOS: BrandLogoEntry[] = [];

export const BRAND_LOGO_BY_ID: Record<string, BrandLogoEntry> = {};

export function getBrandLogoById(id: string): BrandLogoEntry | undefined {
   return BRAND_LOGO_BY_ID[id];
}
