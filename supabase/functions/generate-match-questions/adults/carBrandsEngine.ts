// Adult-Friendly Visual Topic #4: Car Badges & Automotive (`car_brands`)
// 0ms SVG Car Emblems + 2x2 Badge Grids + Real SVG Dashboard Warning Lights + Models & Auto Trivia!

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

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

export interface CarBadgeEntry {
   id: string;
   brand: string;
   country: string;
   iconicModel: string;
   tier: ProceduralTier;
   bgTop: string;
   bgBot: string;
   fact: string;
}

export const CAR_BADGES: readonly CarBadgeEntry[] = [
   { id: "mercedes", brand: "Mercedes-Benz", country: "Germany", iconicModel: "G-Class (G-Wagon)", tier: 1, bgTop: "#1E293B", bgBot: "#020617", fact: "Mercedes' three-pointed star symbolizes mastery over land, sea, and air!" },
   { id: "audi", brand: "Audi", country: "Germany", iconicModel: "R8 / Q7", tier: 1, bgTop: "#18181B", bgBot: "#09090B", fact: "Audi's four interlocking rings represent the 1932 merger of 4 German automakers (Auto Union)." },
   { id: "bmw", brand: "BMW", country: "Germany", iconicModel: "M3 / X5", tier: 1, bgTop: "#0F172A", bgBot: "#1E3A8A", fact: "BMW's blue-and-white quarters mirror the state flag colors of Bavaria!" },
   { id: "toyota", brand: "Toyota", country: "Japan", iconicModel: "Corolla / Camry", tier: 1, bgTop: "#7F1D1D", bgBot: "#0F172A", fact: "Toyota's three overlapping ovals spell every letter of 'TOYOTA' hidden inside the mark!" },
   { id: "volkswagen", brand: "Volkswagen", country: "Germany", iconicModel: "Golf / Beetle", tier: 1, bgTop: "#1E3A8A", bgBot: "#0F172A", fact: "Volkswagen literally means 'People's Car' in German — stacking V atop W." },
   { id: "mitsubishi", brand: "Mitsubishi", country: "Japan", iconicModel: "Lancer / Pajero", tier: 1, bgTop: "#450A0A", bgBot: "#09090B", fact: "'Mitsu' (three) + 'hishi' (water chestnut/diamond) = Three Red Diamonds!" },
   { id: "chevrolet", brand: "Chevrolet", country: "United States", iconicModel: "Camaro / Corvette", tier: 1, bgTop: "#78350F", bgBot: "#0F172A", fact: "Chevrolet's golden 'Bowtie' emblem has graced Chevy grilles since 1913." },
   { id: "tesla", brand: "Tesla", country: "United States", iconicModel: "Model 3 / Model Y", tier: 1, bgTop: "#991B1B", bgBot: "#09090B", fact: "Tesla's sleek 'T' is shaped like a cross-section of an electric motor rotor pole!" },
   { id: "honda", brand: "Honda", country: "Japan", iconicModel: "Civic / Accord", tier: 1, bgTop: "#334155", bgBot: "#0F172A", fact: "Honda's stylized 'H' sits inside a rounded trapezoid — world's largest engine maker!" },
   { id: "hyundai", brand: "Hyundai", country: "South Korea", iconicModel: "Elantra / Tucson", tier: 1, bgTop: "#1E3A8A", bgBot: "#020617", fact: "Hyundai's slanted 'H' secretly depicts two people shaking hands (company and customer)!" },
   { id: "renault", brand: "Renault", country: "France", iconicModel: "Clio / Megane", tier: 2, bgTop: "#713F12", bgBot: "#0F172A", fact: "Renault's geometric diamond ('Losange') has evolved since 1925 in France." },
   { id: "citroen", brand: "Citroën", country: "France", iconicModel: "DS / 2CV", tier: 2, bgTop: "#450A0A", bgBot: "#18181B", fact: "André Citroën's double chevron celebrates the herringbone gear teeth his factory patented!" },
   { id: "subaru", brand: "Subaru", country: "Japan", iconicModel: "WRX / Outback", tier: 2, bgTop: "#1E3A8A", bgBot: "#020617", fact: "'Subaru' is the Japanese name for the Pleiades star cluster — hence its 6 gleaming stars!" },
   { id: "mazda", brand: "Mazda", country: "Japan", iconicModel: "MX-5 Miata / CX-5", tier: 2, bgTop: "#1F2937", bgBot: "#030712", fact: "Mazda's winged 'M' resembles an owl spreading its wings toward the future." },
   { id: "ferrari", brand: "Ferrari", country: "Italy", iconicModel: "488 / LaFerrari", tier: 1, bgTop: "#B91C1C", bgBot: "#7F1D1D", fact: "Ferrari's Prancing Horse shield sits on canary yellow — the official color of Modena, Italy!" },
   { id: "lexus", brand: "Lexus", country: "Japan", iconicModel: "RX 350 / ES 350", tier: 2, bgTop: "#0F172A", bgBot: "#1E293B", fact: "Toyota launched luxury division Lexus in 1989 with the sculpted oval 'L' mark." },
];

export interface DashLightEntry {
   id: string;
   name: string;
   color: string;
   tier: ProceduralTier;
   note: string;
}

export const DASH_LIGHTS: readonly DashLightEntry[] = [
   { id: "check_engine", name: "Check Engine Light", color: "#F59E0B", tier: 1, note: "Alerts you to an engine, emissions, or sensor fault (flashing means pull over safely!)." },
   { id: "oil_pressure", name: "Low Engine Oil Pressure", color: "#EF4444", tier: 1, note: "Looks like an old oil can — RED means stop the engine immediately to prevent seizure!" },
   { id: "battery", name: "Battery / Charging Alert", color: "#EF4444", tier: 1, note: "Signals an alternator or battery charging failure — your car may stall once battery drains." },
   { id: "coolant_temp", name: "Engine Overheating (Coolant)", color: "#EF4444", tier: 1, note: "A thermometer dipping into wavy liquid — pull over and let the engine cool before opening!" },
   { id: "fuel_low", name: "Low Fuel Warning", color: "#F59E0B", tier: 1, note: "Bonus tip: the tiny arrow next to the fuel pump tells you which side your gas cap is on!" },
   { id: "tire_pressure", name: "Low Tire Pressure (TPMS)", color: "#F59E0B", tier: 1, note: "Exclamation mark inside a flat tire cross-section — check and inflate your tires!" },
   { id: "abs", name: "ABS (Anti-Lock Brakes) Fault", color: "#F59E0B", tier: 2, note: "Normal brakes still work, but anti-skid pulsing during hard emergency braking is disabled." },
   { id: "high_beam", name: "High-Beam Headlights ON", color: "#3B82F6", tier: 1, note: "The bright blue headlight beam reminds you to dip lights for oncoming drivers!" },
   { id: "seatbelt", name: "Seatbelt Unfastened", color: "#EF4444", tier: 1, note: "Reminds driver or passengers to buckle up before driving." },
   { id: "brake_warn", name: "Parking Brake / Brake Fluid", color: "#EF4444", tier: 2, note: "Either the handbrake is still engaged or brake fluid pressure is dangerously low!" },
];

const BADGE_MAP = new Map(CAR_BADGES.map((c) => [c.id, c]));
const DASH_MAP = new Map(DASH_LIGHTS.map((d) => [d.id, d]));

export function getCarBadgeById(id: string): CarBadgeEntry | undefined {
   return BADGE_MAP.get(id);
}
export function getDashLightById(id: string): DashLightEntry | undefined {
   return DASH_MAP.get(id);
}

export type ParsedCarToken =
   | { kind: "badge"; id: string; mono: boolean }
   | { kind: "dash"; id: string };

export function parseCarToken(token: string): ParsedCarToken | null {
   if (!token || !token.startsWith("car:")) return null;
   const parts = token.split(":");
   if (parts[1] === "badge" && parts[2] && BADGE_MAP.has(parts[2])) {
      return { kind: "badge", id: parts[2], mono: parts[3] === "mono" };
   }
   if (parts[1] === "dash" && parts[2] && DASH_MAP.has(parts[2])) {
      return { kind: "dash", id: parts[2] };
   }
   return null;
}

export type CarBrandsArchetype =
   | "car_badge_identify"
   | "car_badge_grid"
   | "car_dashboard_light"
   | "car_country_origin"
   | "car_auto_trivia";

const carBadgeIdentifySpec: ArchetypeSpec<"car_badge_identify"> = {
   id: "car_badge_identify",
   weight: 1.35,
   generate(tier, rng) {
      const pool = CAR_BADGES.filter((b) => b.tier <= Math.max(2, tier));
      const target = pick(pool, rng);
      const traps = seededShuffle(CAR_BADGES.filter((b) => b.id !== target.id), rng)
         .slice(0, 3)
         .map((b) => b.brand);
      const choices = finalizeChoices(target.brand, traps, rng);
      if (!choices) return null;
      const mono = tier >= 4 && rng() < 0.35 ? ":mono" : "";
      return {
         prompt: mono ? "Identify this monochrome car emblem:" : "Which automaker uses this iconic emblem?",
         choices,
         answer: target.brand,
         imageUrl: `car:badge:${target.id}${mono}`,
         explanation: target.fact,
         conceptKey: `car_badge_${target.id}`,
      };
   },
};

const carBadgeGridSpec: ArchetypeSpec<"car_badge_grid"> = {
   id: "car_badge_grid",
   weight: 1.1,
   generate(tier, rng) {
      const pool = CAR_BADGES.filter((b) => b.tier <= Math.max(2, tier));
      const picked = seededShuffle(pool, rng).slice(0, 4);
      const target = picked[0];
      const shuffled = seededShuffle(picked, rng);
      return {
         prompt: `Tap the emblem for ${target.brand}:`,
         choices: shuffled.map((b) => b.brand),
         answer: target.brand,
         imageUrls: shuffled.map((b) => `car:badge:${b.id}`),
         explanation: target.fact,
         conceptKey: `car_grid_${target.id}`,
      };
   },
};

const carDashboardLightSpec: ArchetypeSpec<"car_dashboard_light"> = {
   id: "car_dashboard_light",
   weight: 1.15,
   generate(tier, rng) {
      const pool = DASH_LIGHTS.filter((d) => d.tier <= Math.max(2, tier));
      const target = pick(pool, rng);
      const traps = seededShuffle(DASH_LIGHTS.filter((d) => d.id !== target.id), rng)
         .slice(0, 3)
         .map((d) => d.name);
      const choices = finalizeChoices(target.name, traps, rng);
      if (!choices) return null;
      return {
         prompt: "What does this car dashboard warning light mean?",
         choices,
         answer: target.name,
         imageUrl: `car:dash:${target.id}`,
         explanation: target.note,
         conceptKey: `car_dash_${target.id}`,
      };
   },
};

const carCountryOriginSpec: ArchetypeSpec<"car_country_origin"> = {
   id: "car_country_origin",
   weight: 0.95,
   generate(tier, rng) {
      const pool = CAR_BADGES.filter((b) => b.tier <= tier + 1);
      const target = pick(pool, rng);
      if (rng() < 0.5) {
         const traps = seededShuffle(CAR_BADGES.filter((b) => b.id !== target.id), rng)
            .slice(0, 3)
            .map((b) => b.brand);
         const choices = finalizeChoices(target.brand, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Which carmaker builds the legendary "${target.iconicModel}"?`,
            choices,
            answer: target.brand,
            explanation: `${target.brand} (${target.country}) builds the ${target.iconicModel}.`,
            conceptKey: `car_model_${target.id}`,
         };
      }
      const countries = ["Germany", "Japan", "United States", "Italy", "South Korea", "France", "United Kingdom", "Sweden"];
      const traps = seededShuffle(countries.filter((c) => c !== target.country), rng).slice(0, 3);
      const choices = finalizeChoices(target.country, traps, rng);
      if (!choices) return null;
      return {
         prompt: `Which country is ${target.brand} originally from?`,
         choices,
         answer: target.country,
         imageUrl: `car:badge:${target.id}`,
         explanation: `${target.brand} was founded in ${target.country}.`,
         conceptKey: `car_country_${target.id}`,
      };
   },
};

const AUTO_TRIVIA: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which automaker gave away the 3-point seatbelt patent for FREE in 1959 to save millions of lives?", answer: "Volvo", traps: ["Ford", "Mercedes-Benz", "Toyota"], note: "Volvo engineer Nils Bohlin invented the 3-point seatbelt — estimated to have saved 1+ million lives!", key: "car_f_volvo" },
   { tier: 1, prompt: "Which legendary Toyota sedan is the BEST-SELLING car nameplate in automotive history (50M+ sold)?", answer: "Toyota Corolla", traps: ["Honda Civic", "Ford Mustang", "VW Golf"], note: "Introduced in 1966, a Toyota Corolla sells roughly every 30 seconds somewhere on Earth!", key: "car_f_corolla" },
   { tier: 1, prompt: "What does `EV` stand for in modern cars like the Tesla Model Y or BYD Seal?", answer: "Electric Vehicle", traps: ["Engine Valve", "Eco Van", "Express Velocity"], note: "Battery EVs run purely on electric motors with zero tailpipe emissions.", key: "car_f_ev" },
   { tier: 2, prompt: "Which Italian supercar company originally started out manufacturing farm TRACTORS?", answer: "Lamborghini", traps: ["Ferrari", "Maserati", "Bugatti"], note: "Ferruccio Lamborghini built tractors until a famous feud with Enzo Ferrari sparked Lamborghini supercars!", key: "car_f_lambo" },
   { tier: 2, prompt: "What does `ABS` stand for in automotive safety?", answer: "Anti-Lock Braking System", traps: ["Auto Battery Saver", "Active Bumper Sensor", "Airbag Backup System"], note: "ABS prevents wheels from locking up during panic braking so you can still steer!", key: "car_f_abs" },
   { tier: 2, prompt: "Which two F1 legends are tied at the top with 7 World Drivers' Championships each?", answer: "Lewis Hamilton & Michael Schumacher", traps: ["Ayrton Senna & Max Verstappen", "Sebastian Vettel & Alain Prost", "Niki Lauda & Fernando Alonso"], note: "Both Schumacher and Hamilton reached an astonishing 7 F1 World Titles!", key: "car_f_f1_7" },
   { tier: 3, prompt: "What does a `Turbocharger` use to force extra air into an engine for more power?", answer: "Spinning exhaust gases", traps: ["The car's air conditioner", "Electric spark plugs", "Brake pad friction"], note: "Exhaust gas spins a turbine that compresses intake air, giving small engines big power!", key: "car_f_turbo" },
];

const carAutoTriviaSpec: ArchetypeSpec<"car_auto_trivia"> = {
   id: "car_auto_trivia",
   weight: 0.9,
   generate(tier, rng) {
      const eligible = AUTO_TRIVIA.filter((a) => a.tier <= tier);
      const item = pick(eligible.length ? eligible : AUTO_TRIVIA, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

export const CAR_BRANDS_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<CarBrandsArchetype>> = [
   carBadgeIdentifySpec,
   carBadgeGridSpec,
   carDashboardLightSpec,
   carCountryOriginSpec,
   carAutoTriviaSpec,
];

export type CarBrandsQuestion = ProceduralQuestion<CarBrandsArchetype>;

export function generateCarBrandsRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): CarBrandsQuestion {
   return runMatchDirectorRound(CAR_BRANDS_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateCarBrandsMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): CarBrandsQuestion[] {
   return runMatchDirectorMatch(seed, count, CAR_BRANDS_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
