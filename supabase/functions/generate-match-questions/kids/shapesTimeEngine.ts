// Kid-Friendly Visual Topic #3: Clocks, Shapes & Brain Play (`shapes_time`)
// 100% pure-procedural 0ms SVG visual arena: Analog Clocks, 2D/3D Shapes, Compass & Pattern Play!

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

export interface PlayShapeEntry {
   id: string;
   name: string;
   tier: ProceduralTier;
   sidesLabel: string;
   dimension: "2D" | "3D";
   color: string;
   fact: string;
}

export const PLAY_SHAPES: readonly PlayShapeEntry[] = [
   { id: "circle", name: "Circle", tier: 1, sidesLabel: "0 straight sides", dimension: "2D", color: "#38BDF8", fact: "Every point on a circle is the exact same distance from its center." },
   { id: "triangle", name: "Triangle", tier: 1, sidesLabel: "3 sides", dimension: "2D", color: "#F59E0B", fact: "A triangle has 3 sides and 3 corners — the strongest shape in bridge building!" },
   { id: "square", name: "Square", tier: 1, sidesLabel: "4 equal sides", dimension: "2D", color: "#22C55E", fact: "A square has 4 equal sides and four 90° right angles." },
   { id: "rectangle", name: "Rectangle", tier: 1, sidesLabel: "4 sides (2 long, 2 short)", dimension: "2D", color: "#6366F1", fact: "A rectangle has 4 right angles with opposite sides equal in length." },
   { id: "star", name: "Star", tier: 1, sidesLabel: "5 points", dimension: "2D", color: "#FACC15", fact: "A classic 5-pointed star has 10 straight outer edges." },
   { id: "pentagon", name: "Pentagon", tier: 1, sidesLabel: "5 sides", dimension: "2D", color: "#EC4899", fact: "Greek 'penta' means five — a pentagon has 5 straight sides." },
   { id: "hexagon", name: "Hexagon", tier: 1, sidesLabel: "6 sides", dimension: "2D", color: "#10B981", fact: "Honeybees build honeycombs in hexagons because 6-sided cells pack with zero wasted space!" },
   { id: "octagon", name: "Octagon", tier: 1, sidesLabel: "8 sides", dimension: "2D", color: "#EF4444", fact: "An octagon has 8 sides (just like an octopus has 8 arms and a STOP sign has 8 edges!)." },
   { id: "rhombus", name: "Rhombus (Diamond)", tier: 2, sidesLabel: "4 equal slanted sides", dimension: "2D", color: "#A855F7", fact: "A rhombus has 4 equal sides like a square tilted on its side." },
   { id: "trapezoid", name: "Trapezoid", tier: 2, sidesLabel: "4 sides (1 parallel pair)", dimension: "2D", color: "#14B8A6", fact: "A trapezoid has exactly one pair of parallel top and bottom edges." },
   { id: "crescent", name: "Crescent", tier: 1, sidesLabel: "2 curved arcs", dimension: "2D", color: "#FDE047", fact: "A crescent looks like a curved sliver of the Moon." },
   { id: "heptagon", name: "Heptagon", tier: 3, sidesLabel: "7 sides", dimension: "2D", color: "#FB923C", fact: "Greek 'hepta' means seven — UK 50p and 20p coins are curved heptagons!" },
   { id: "cube", name: "Cube", tier: 1, sidesLabel: "6 square faces", dimension: "3D", color: "#3B82F6", fact: "A standard die or Rubik's Cube has 6 square faces, 12 edges, and 8 corners." },
   { id: "cylinder", name: "Cylinder", tier: 1, sidesLabel: "2 circular ends", dimension: "3D", color: "#F97316", fact: "A soda can or battery is shaped like a cylinder!" },
   { id: "cone", name: "Cone", tier: 1, sidesLabel: "1 circular base + 1 tip", dimension: "3D", color: "#EAB308", fact: "Traffic cones and ice-cream cones taper smoothly from a circle to a point." },
   { id: "pyramid", name: "Pyramid", tier: 1, sidesLabel: "Triangular sides to 1 peak", dimension: "3D", color: "#D97706", fact: "A square pyramid has a square base and 4 triangular faces meeting at the top." },
];

const SHAPE_MAP = new Map(PLAY_SHAPES.map((s) => [s.id, s]));

export function getPlayShapeById(id: string): PlayShapeEntry | undefined {
   return SHAPE_MAP.get(id);
}

export type CompassDirection = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

export const COMPASS_META: Record<CompassDirection, { name: string; deg: number; tier: ProceduralTier }> = {
   N: { name: "North", deg: 0, tier: 1 },
   E: { name: "East", deg: 90, tier: 1 },
   S: { name: "South", deg: 180, tier: 1 },
   W: { name: "West", deg: 270, tier: 1 },
   NE: { name: "North-East", deg: 45, tier: 2 },
   SE: { name: "South-East", deg: 135, tier: 2 },
   SW: { name: "South-West", deg: 225, tier: 2 },
   NW: { name: "North-West", deg: 315, tier: 2 },
};

export type ParsedPlayToken =
   | { kind: "clock"; hour: number; minute: number }
   | { kind: "shape"; id: string }
   | { kind: "compass"; dir: CompassDirection };

export function parsePlayToken(token: string): ParsedPlayToken | null {
   if (!token || !token.startsWith("play:")) return null;
   const parts = token.split(":");
   if (parts[1] === "clock" && parts.length >= 4) {
      const hour = Number(parts[2]);
      const minute = Number(parts[3]);
      if (Number.isFinite(hour) && Number.isFinite(minute)) {
         return { kind: "clock", hour, minute };
      }
   }
   if (parts[1] === "shape" && parts[2] && SHAPE_MAP.has(parts[2])) {
      return { kind: "shape", id: parts[2] };
   }
   if (parts[1] === "compass" && parts[2] && parts[2] in COMPASS_META) {
      return { kind: "compass", dir: parts[2] as CompassDirection };
   }
   return null;
}

function fmtTime(h: number, m: number): string {
   const hh = ((h - 1 + 12) % 12) + 1;
   return `${hh}:${String(m).padStart(2, "0")}`;
}

export type ShapesTimeArchetype =
   | "play_read_clock"
   | "play_name_shape"
   | "play_shape_grid"
   | "play_compass_dir"
   | "play_brain_pattern";

const playReadClockSpec: ArchetypeSpec<"play_read_clock"> = {
   id: "play_read_clock",
   weight: 1.3,
   generate(tier, rng) {
      const hour = Math.floor(rng() * 12) + 1;
      const minutePool =
         tier <= 1
            ? [0, 30]
            : tier === 2
              ? [0, 15, 30, 45]
              : [5, 10, 15, 20, 25, 35, 40, 45, 50, 55];
      const minute = pick(minutePool, rng);

      // Tier 3+ occasional elapsed-time jump (+30 or +15 mins!)
      if (tier >= 3 && rng() < 0.35) {
         const jump = pick([15, 30], rng);
         const totalMin = hour * 60 + minute + jump;
         const nextH = ((Math.floor(totalMin / 60) - 1) % 12) + 1;
         const nextM = totalMin % 60;
         const ans = fmtTime(nextH, nextM);
         const traps = [
            fmtTime(hour, minute),
            fmtTime(nextH + 1, nextM),
            fmtTime(nextH, (nextM + 15) % 60),
            fmtTime(nextH, (nextM + 30) % 60),
         ];
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `What time will it be ${jump} minutes AFTER this clock?`,
            choices,
            answer: ans,
            imageUrl: `play:clock:${hour}:${minute}`,
            explanation: `The clock shows ${fmtTime(hour, minute)}; adding ${jump} minutes makes ${ans}.`,
            conceptKey: `play_clock_add_${hour}_${minute}_${jump}`,
         };
      }

      const ans = fmtTime(hour, minute);
      const traps = seededShuffle(
         [
            fmtTime(hour + 1, minute),
            fmtTime(hour - 1, minute),
            fmtTime(hour, (minute + 30) % 60),
            fmtTime(hour, (minute + 15) % 60),
            fmtTime(Math.max(1, Math.round(minute / 5) || 12), (hour * 5) % 60),
         ].filter((t) => t !== ans),
         rng,
      );
      const choices = finalizeChoices(ans, traps, rng);
      if (!choices) return null;
      return {
         prompt: "What time does this clock show?",
         choices,
         answer: ans,
         imageUrl: `play:clock:${hour}:${minute}`,
         explanation: `The short hour hand points to ${hour} and the long minute hand points to :${String(minute).padStart(2, "0")} → ${ans}.`,
         conceptKey: `play_clock_${hour}_${minute}`,
      };
   },
};

const playNameShapeSpec: ArchetypeSpec<"play_name_shape"> = {
   id: "play_name_shape",
   weight: 1.15,
   generate(tier, rng) {
      const pool = PLAY_SHAPES.filter((s) => s.tier <= tier);
      const target = pick(pool.length ? pool : PLAY_SHAPES, rng);
      const sameDim = PLAY_SHAPES.filter((s) => s.id !== target.id && s.dimension === target.dimension);
      const others = sameDim.length >= 3 ? sameDim : PLAY_SHAPES.filter((s) => s.id !== target.id);
      const distractors = seededShuffle(others, rng)
         .slice(0, 3)
         .map((s) => s.name);
      const choices = finalizeChoices(target.name, distractors, rng);
      if (!choices) return null;
      return {
         prompt: `Name this ${target.dimension} shape:`,
         choices,
         answer: target.name,
         imageUrl: `play:shape:${target.id}`,
         explanation: `${target.name} (${target.sidesLabel}) — ${target.fact}`,
         conceptKey: `play_shape_${target.id}`,
      };
   },
};

const playShapeGridSpec: ArchetypeSpec<"play_shape_grid"> = {
   id: "play_shape_grid",
   weight: 1.05,
   generate(tier, rng) {
      const pool = PLAY_SHAPES.filter((s) => s.tier <= Math.max(2, tier));
      const picked = seededShuffle(pool, rng).slice(0, 4);
      const target = picked[0];
      const shuffled = seededShuffle(picked, rng);
      return {
         prompt: `Tap the ${target.name}:`,
         choices: shuffled.map((s) => s.name),
         answer: target.name,
         imageUrls: shuffled.map((s) => `play:shape:${s.id}`),
         explanation: target.fact,
         conceptKey: `play_grid_${target.id}`,
      };
   },
};

const ALL_DIRS = Object.keys(COMPASS_META) as CompassDirection[];

const playCompassDirSpec: ArchetypeSpec<"play_compass_dir"> = {
   id: "play_compass_dir",
   weight: 0.9,
   generate(tier, rng) {
      const pool = ALL_DIRS.filter((d) => COMPASS_META[d].tier <= tier);
      const target = pick(pool.length ? pool : ALL_DIRS, rng);
      const meta = COMPASS_META[target];
      const distractors = seededShuffle(ALL_DIRS.filter((d) => d !== target), rng)
         .slice(0, 3)
         .map((d) => COMPASS_META[d].name);
      const choices = finalizeChoices(meta.name, distractors, rng);
      if (!choices) return null;
      return {
         prompt: "Which direction is the red compass arrow pointing?",
         choices,
         answer: meta.name,
         imageUrl: `play:compass:${target}`,
         explanation: `Remember "Never Eat Soggy Waffles" clockwise (N → E → S → W): arrow points ${meta.name}!`,
         conceptKey: `play_compass_${target}`,
      };
   },
};

const playBrainPatternSpec: ArchetypeSpec<"play_brain_pattern"> = {
   id: "play_brain_pattern",
   weight: 0.95,
   generate(tier, rng) {
      // Mix crisp kid-friendly number/pattern & calendar puzzles
      if (rng() < 0.5) {
         const step = tier <= 1 ? pick([2, 5, 10], rng) : pick([3, 4, 6, 7], rng);
         const start = Math.floor(rng() * 6) + 1;
         const seq = [start, start + step, start + step * 2, start + step * 3];
         const ansNum = start + step * 4;
         const ans = String(ansNum);
         const traps = seededShuffle(
            [ansNum + step, ansNum - 1, ansNum + 1, ansNum + 2, Math.max(1, ansNum - step)],
            rng,
         )
            .filter((n) => n !== ansNum)
            .map(String);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `What number comes next?  ${seq.join(", ")}, ___`,
            choices,
            answer: ans,
            explanation: `Each number grows by +${step}: ${seq[3]} + ${step} = ${ansNum}.`,
            conceptKey: `play_seq_${start}_${step}`,
         };
      }

      const brainFacts: readonly {
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }[] = [
         { tier: 1, prompt: "How many months in a year have 31 days?", answer: "7 months", distractors: ["6 months", "5 months", "8 months"], explanation: "Jan, Mar, May, Jul, Aug, Oct, and Dec all have 31 days!", key: "play_cal_31" },
         { tier: 1, prompt: "How many minutes are in ONE full hour?", answer: "60 minutes", distractors: ["30 minutes", "100 minutes", "24 minutes"], explanation: "There are 60 seconds in a minute and 60 minutes in an hour.", key: "play_min_60" },
         { tier: 1, prompt: "How many sides does a standard STOP sign (octagon) have?", answer: "8 sides", distractors: ["6 sides", "5 sides", "10 sides"], explanation: "Every international STOP sign is an 8-sided octagon.", key: "play_stop_8" },
         { tier: 1, prompt: "How many days are in a Leap Year?", answer: "366 days", distractors: ["365 days", "360 days", "364 days"], explanation: "Every 4 years, February gets a bonus day (Feb 29), making 366 days!", key: "play_leap_366" },
         { tier: 1, prompt: "How many colors are in a classic rainbow (ROYGBIV)?", answer: "7 colors", distractors: ["5 colors", "6 colors", "8 colors"], explanation: "Red, Orange, Yellow, Green, Blue, Indigo, and Violet = 7!", key: "play_rainbow_7" },
         { tier: 2, prompt: "If you face North and turn 90° to your RIGHT, which way are you facing?", answer: "East", distractors: ["West", "South", "North-West"], explanation: "Clockwise from North goes East → South → West.", key: "play_turn_east" },
         { tier: 2, prompt: "What do all the interior angles of ANY triangle always add up to?", answer: "180°", distractors: ["90°", "360°", "100°"], explanation: "No matter how skinny or wide a triangle is, its 3 angles sum to 180°.", key: "play_tri_180" },
         { tier: 2, prompt: "How many corners (vertices) does a solid 3D Cube have?", answer: "8 corners", distractors: ["6 corners", "12 corners", "4 corners"], explanation: "A cube has 6 faces, 12 edges, and 8 sharp corners.", key: "play_cube_8" },
         { tier: 3, prompt: "How many seconds are in ONE full hour?", answer: "3,600 seconds", distractors: ["600 seconds", "6,000 seconds", "1,200 seconds"], explanation: "60 minutes × 60 seconds = 3,600 seconds per hour.", key: "play_sec_3600" },
      ];
      const eligible = brainFacts.filter((b) => b.tier <= tier);
      const item = pick(eligible.length ? eligible : brainFacts, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};

export const SHAPES_TIME_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<ShapesTimeArchetype>> = [
   playReadClockSpec,
   playNameShapeSpec,
   playShapeGridSpec,
   playCompassDirSpec,
   playBrainPatternSpec,
];

export type ShapesTimeQuestion = ProceduralQuestion<ShapesTimeArchetype>;

export function generateShapesTimeRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): ShapesTimeQuestion {
   return runMatchDirectorRound(SHAPES_TIME_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateShapesTimeMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ShapesTimeQuestion[] {
   return runMatchDirectorMatch(seed, count, SHAPES_TIME_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
