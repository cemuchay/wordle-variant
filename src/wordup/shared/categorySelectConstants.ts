import { safeLocalStorage } from "../../utils/storage";

export const RECENTS_KEY = "wordup_recent_categories";
export const MAX_RECENTS = 5;

export const CLICKS_KEY = "wordup_topic_clicks";

export interface TopicClickData {
   count: number;
   lastClicked: number;
}

export function loadRecents(): string[] {
   try {
      const raw = safeLocalStorage.getItem(RECENTS_KEY);
      return raw ? JSON.parse(raw) : [];
   } catch {
      return [];
   }
}

export function saveRecents(ids: string[]) {
   try {
      safeLocalStorage.setItem(RECENTS_KEY, JSON.stringify(ids));
   } catch {
      /* ignore */
   }
}

export function pushRecent(ids: string[], id: string): string[] {
   const filtered = ids.filter((i) => i !== id);
   return [id, ...filtered].slice(0, MAX_RECENTS);
}

export function loadClickData(): Record<string, TopicClickData> {
   try {
      const raw = safeLocalStorage.getItem(CLICKS_KEY);
      return raw ? JSON.parse(raw) : {};
   } catch {
      return {};
   }
}

function saveClickData(data: Record<string, TopicClickData>) {
   try {
      safeLocalStorage.setItem(CLICKS_KEY, JSON.stringify(data));
   } catch {
      /* ignore */
   }
}

export function recordClick(id: string): Record<string, TopicClickData> {
   const data = loadClickData();
   const existing = data[id];
   data[id] = {
      count: (existing?.count || 0) + 1,
      lastClicked: Date.now(),
   };
   saveClickData(data);
   return data;
}

function clickScore(item: TopicClickData): number {
   const hoursAgo = (Date.now() - item.lastClicked) / 3600000;
   const recencyBoost = Math.max(0, 1 - hoursAgo / 24);
   return item.count + recencyBoost;
}

export function getTopFrequentCategories(
   data: Record<string, TopicClickData>,
   topN: number = 4
): string[] {
   return Object.entries(data)
      .sort(([, a], [, b]) => clickScore(b) - clickScore(a))
      .slice(0, topN)
      .map(([id]) => id);
}

export const CATEGORY_STYLE_MAP: Record<
   string,
   {
      emoji: string;
      gradient: string;
      glow: string;
      border: string;
      svg?: string;
   }
> = {
   mixed: {
      emoji: "🎲",
      gradient: "from-emerald-950/40 via-emerald-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(16,185,129,0.15)]",
      border: "border-emerald-500/50 text-emerald-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10"/><path d="M6 10h10"/></svg>`,
   },
   maths: {
      emoji: "🧮",
      gradient: "from-orange-950/40 via-orange-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(249,115,22,0.15)]",
      border: "border-orange-500/50 text-orange-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="8" y1="8" x2="12" y2="8"/><line x1="10" y1="6" x2="10" y2="10"/><line x1="14" y1="8" x2="18" y2="8"/><line x1="8.5" y1="14.5" x2="11.5" y2="17.5"/><line x1="11.5" y1="14.5" x2="8.5" y2="17.5"/><line x1="14" y1="15" x2="18" y2="15"/><line x1="14" y1="17.5" x2="18" y2="17.5"/></svg>`,
   },
   advanced_maths: {
      emoji: "∫",
      gradient: "from-indigo-950/40 via-cyan-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(6,182,212,0.18)]",
      border: "border-cyan-500/50 text-cyan-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 4H7l6 8-6 8h11"/></svg>`,
   },
   english_language: {
      emoji: "📚",
      gradient: "from-blue-950/40 via-blue-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(59,130,246,0.15)]",
      border: "border-blue-500/50 text-blue-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>`,
   },
   english_fundamentals: {
      emoji: "📖",
      gradient: "from-teal-950/40 via-teal-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(20,184,166,0.15)]",
      border: "border-teal-500/50 text-teal-400",
   },
   vowel_drop: {
      emoji: "🅰️",
      gradient: "from-red-950/40 via-red-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(239,68,68,0.15)]",
      border: "border-red-500/50 text-red-400",
   },
   anagram_scrambled: {
      emoji: "🔀",
      gradient: "from-orange-950/40 via-orange-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(249,115,22,0.15)]",
      border: "border-orange-500/50 text-orange-400",
   },
   reverse_wordle: {
      emoji: "🔄",
      gradient: "from-yellow-950/40 via-yellow-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(234,179,8,0.15)]",
      border: "border-yellow-500/50 text-yellow-400",
   },
   missing_letter: {
      emoji: "🧩",
      gradient: "from-green-950/40 via-green-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(34,197,94,0.15)]",
      border: "border-green-500/50 text-green-400",
   },
   word_ladder: {
      emoji: "🪜",
      gradient: "from-teal-950/40 via-teal-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(20,184,166,0.15)]",
      border: "border-teal-500/50 text-teal-400",
   },
   rhyme_match: {
      emoji: "🎵",
      gradient: "from-sky-950/40 via-sky-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(14,165,233,0.15)]",
      border: "border-sky-500/50 text-sky-400",
   },
   letter_count: {
      emoji: "🔢",
      gradient: "from-blue-950/40 via-blue-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(59,130,246,0.15)]",
      border: "border-blue-500/50 text-blue-400",
   },
   capitals_clash: {
      emoji: "🌍",
      gradient: "from-indigo-950/40 via-indigo-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(99,102,241,0.15)]",
      border: "border-indigo-500/50 text-indigo-400",
   },
   currency_exchange: {
      emoji: "💸",
      gradient: "from-purple-950/40 via-purple-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(168,85,247,0.15)]",
      border: "border-purple-500/50 text-purple-400",
   },
   flag_bearer: {
      emoji: "🚩",
      gradient: "from-fuchsia-950/40 via-fuchsia-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(217,70,239,0.15)]",
      border: "border-fuchsia-500/50 text-fuchsia-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
   },
   logos: {
      emoji: "🎨",
      gradient: "from-rose-950/40 via-fuchsia-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(244,63,94,0.20)]",
      border: "border-rose-500/50 text-rose-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/><path d="M12 7.5a5.5 5.5 0 0 0 0 9"/></svg>`,
   },
   country_shapes: {
      emoji: "🗺️",
      gradient: "from-emerald-950/40 via-teal-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(16,185,129,0.20)]",
      border: "border-emerald-500/50 text-emerald-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`,
   },
   signs_symbols: {
      emoji: "🛑",
      gradient: "from-amber-950/40 via-red-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(245,158,11,0.20)]",
      border: "border-amber-500/50 text-amber-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
   },
   emoji_blitz: {
      emoji: "😎",
      gradient: "from-yellow-950/40 via-amber-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(250,204,21,0.20)]",
      border: "border-yellow-500/50 text-yellow-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>`,
   },
   color_eye: {
      emoji: "🌈",
      gradient: "from-fuchsia-950/40 via-cyan-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(217,70,239,0.22)]",
      border: "border-fuchsia-500/50 text-fuchsia-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`,
   },
   football_kits: {
      emoji: "👕",
      gradient: "from-green-950/40 via-emerald-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(34,197,94,0.20)]",
      border: "border-green-500/50 text-green-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>`,
   },
   landmarks: {
      emoji: "🗼",
      gradient: "from-orange-950/40 via-sky-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(249,115,22,0.20)]",
      border: "border-orange-500/50 text-orange-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6a3 3 0 0 1 6 0v6"/></svg>`,
   },
   mental_math_blitz: {
      emoji: "🧮",
      gradient: "from-pink-950/40 via-pink-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(236,72,153,0.15)]",
      border: "border-pink-500/50 text-pink-400",
   },
   sequence_solver: {
      emoji: "📈",
      gradient: "from-rose-950/40 via-rose-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(244,63,94,0.15)]",
      border: "border-rose-500/50 text-rose-400",
   },
   element_arena: {
      emoji: "🧪",
      gradient: "from-emerald-950/40 via-emerald-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(16,185,129,0.15)]",
      border: "border-emerald-500/50 text-emerald-400",
   },
   animal_kingdom: {
      emoji: "🦁",
      gradient: "from-amber-950/40 via-amber-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(245,158,11,0.15)]",
      border: "border-amber-500/50 text-amber-400",
   },
   cosmic_frontier: {
      emoji: "🚀",
      gradient: "from-cyan-950/40 via-cyan-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(6,182,212,0.15)]",
      border: "border-cyan-500/50 text-cyan-400",
   },
   cinephile_trivia: {
      emoji: "🎬",
      gradient: "from-violet-950/40 via-violet-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(139,92,246,0.15)]",
      border: "border-violet-500/50 text-violet-400",
   },
   history_milestones: {
      emoji: "🏛️",
      gradient: "from-lime-950/40 via-lime-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(132,204,22,0.15)]",
      border: "border-lime-500/50 text-lime-400",
   },
   naija_music: {
      emoji: "🎧",
      gradient: "from-pink-950/40 via-purple-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(236,72,153,0.15)]",
      border: "border-pink-500/50 text-pink-400",
   },
   naija_celebs: {
      emoji: "🇳🇬",
      gradient: "from-green-950/40 via-emerald-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(34,197,94,0.15)]",
      border: "border-green-500/50 text-green-400",
   },
   unn_lions: {
      emoji: "🦁",
      gradient: "from-red-950/40 via-rose-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(239,68,68,0.15)]",
      border: "border-red-500/50 text-red-400",
   },
   nysc_trivia: {
      emoji: "🪖",
      gradient: "from-yellow-950/40 via-lime-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(132,204,22,0.15)]",
      border: "border-lime-500/50 text-lime-400",
   },
   us_tech_trivia: {
      emoji: "💻",
      gradient: "from-blue-950/40 via-sky-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(59,130,246,0.15)]",
      border: "border-blue-500/50 text-blue-400",
   },
   elon_musk: {
      emoji: "🚘",
      gradient: "from-purple-950/40 via-indigo-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(168,85,247,0.15)]",
      border: "border-purple-500/50 text-purple-400",
   },
   chemistry: {
      emoji: "🧪",
      gradient: "from-emerald-950/40 via-emerald-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(16,185,129,0.15)]",
      border: "border-emerald-500/50 text-emerald-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6.5L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9.5V3"/><path d="M7 15h10"/></svg>`,
   },
   physics: {
      emoji: "⚛️",
      gradient: "from-cyan-950/40 via-sky-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(6,182,212,0.18)]",
      border: "border-cyan-500/50 text-cyan-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1.5" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(90 12 12)"/></svg>`,
   },
   football: {
      emoji: "⚽",
      gradient: "from-green-950/40 via-green-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(34,197,94,0.15)]",
      border: "border-green-500/50 text-green-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m12 2-2 3.5 2.5 2h3L17.5 4z"/><path d="M12 22v-4.5l-2.5-2h-3L4.5 18z"/><path d="M2 12h4.5l2-2.5v-3L5 5z"/><path d="M22 12h-4.5l-2 2.5v3l3.5 1.5z"/><path d="m9.5 7.5 2.5 2 2.5-2v-3h-5z"/><path d="m9.5 16.5 2.5-2 2.5 2v3h-5z"/></svg>`,
   },
   sports: {
      emoji: "🏆",
      gradient: "from-green-950/40 via-emerald-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(34,197,94,0.15)]",
      border: "border-green-500/50 text-green-400",
   },
   geography: {
      emoji: "🌍",
      gradient: "from-sky-950/40 via-sky-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(14,165,233,0.15)]",
      border: "border-sky-500/50 text-sky-400",
   },
   history: {
      emoji: "🏛️",
      gradient: "from-amber-950/40 via-amber-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(245,158,11,0.15)]",
      border: "border-amber-500/50 text-amber-400",
   },
   general_knowledge: {
      emoji: "💡",
      gradient: "from-purple-950/40 via-violet-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(168,85,247,0.15)]",
      border: "border-purple-500/50 text-purple-400",
   },
   movies: {
      emoji: "🎬",
      gradient: "from-rose-950/40 via-red-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(244,63,94,0.20)]",
      border: "border-rose-500/50 text-rose-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16"/><path d="M17 4v16"/><path d="M2 8h5"/><path d="M2 16h5"/><path d="M17 8h5"/><path d="M17 16h5"/></svg>`,
   },
   television: {
      emoji: "📺",
      gradient: "from-violet-950/40 via-violet-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(139,92,246,0.15)]",
      border: "border-violet-500/50 text-violet-400",
   },
   video_games: {
      emoji: "🎮",
      gradient: "from-fuchsia-950/40 via-fuchsia-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(217,70,239,0.15)]",
      border: "border-fuchsia-500/50 text-fuchsia-400",
   },
   music: {
      emoji: "🎵",
      gradient: "from-cyan-950/40 via-blue-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(6,182,212,0.20)]",
      border: "border-cyan-500/50 text-cyan-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
   },
   naija_culture: {
      emoji: "🇳🇬",
      gradient: "from-emerald-950/40 via-green-900/25 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(16,185,129,0.22)]",
      border: "border-emerald-500/50 text-emerald-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
   },
   car_brands: {
      emoji: "🏎️",
      gradient: "from-red-950/40 via-slate-900/30 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(239,68,68,0.20)]",
      border: "border-red-500/50 text-red-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 14.5V21"/><path d="M3.5 10.5 9.8 11.5"/><path d="M20.5 10.5 14.2 11.5"/></svg>`,
   },
   space_cosmos: {
      emoji: "🪐",
      gradient: "from-indigo-950/40 via-violet-900/25 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(99,102,241,0.22)]",
      border: "border-indigo-400/50 text-indigo-300",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5.5"/><path d="M2.5 15.5c2.2 2 7.5 1.2 12.2-1.7s6.9-6.6 4.8-8.6c-1.4-1.3-4.3-1.2-7.4.1"/></svg>`,
   },
   dinosaurs: {
      emoji: "🦖",
      gradient: "from-lime-950/40 via-emerald-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(132,204,22,0.22)]",
      border: "border-lime-500/50 text-lime-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18c3 0 5-2 7-5l2-6c1-2 3-3 6-3h2v4h-3l-2 4 2 2-2 2v4h-3v-4h-3v4H8v-3c-2 1-3 1-5 1z"/></svg>`,
   },
   shapes_time: {
      emoji: "⏰",
      gradient: "from-sky-950/40 via-amber-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(56,189,248,0.22)]",
      border: "border-sky-400/50 text-sky-300",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/></svg>`,
   },
   cartoons_animation: {
      emoji: "✨",
      gradient: "from-pink-950/40 via-amber-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(236,72,153,0.22)]",
      border: "border-pink-400/50 text-pink-300",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/></svg>`,
   },
   world_foods: {
      emoji: "🍛",
      gradient: "from-orange-950/40 via-amber-900/25 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(249,115,22,0.22)]",
      border: "border-orange-400/50 text-orange-300",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M7 11V7"/><path d="M12 11V5"/><path d="M17 11V7"/><path d="M5 20h14"/></svg>`,
   },
   superheroes: {
      emoji: "🦸",
      gradient: "from-blue-950/40 via-rose-900/25 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(59,130,246,0.22)]",
      border: "border-blue-400/50 text-blue-300",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polygon points="12 7.5 13.4 10.6 16.8 11 14.2 13.2 14.9 16.5 12 14.8 9.1 16.5 9.8 13.2 7.2 11 10.6 10.6 12 7.5"/></svg>`,
   },
   business_finance: {
      emoji: "💰",
      gradient: "from-emerald-950/40 via-teal-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(16,185,129,0.22)]",
      border: "border-emerald-400/50 text-emerald-300",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
   },
   psychology_mind: {
      emoji: "🧠",
      gradient: "from-purple-950/40 via-fuchsia-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(168,85,247,0.22)]",
      border: "border-purple-400/50 text-purple-300",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>`,
   },
   health_fitness: {
      emoji: "💪",
      gradient: "from-teal-950/40 via-emerald-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(20,184,166,0.22)]",
      border: "border-teal-400/50 text-teal-300",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
   },
   animals: {
      emoji: "🐾",
      gradient: "from-yellow-950/40 via-lime-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(132,204,22,0.18)]",
      border: "border-lime-500/50 text-lime-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>`,
   },
   computers: {
      emoji: "💻",
      gradient: "from-sky-950/40 via-blue-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(14,165,233,0.18)]",
      border: "border-sky-500/50 text-sky-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
   },
   mythology: {
      emoji: "⚡",
      gradient: "from-amber-950/40 via-yellow-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(245,158,11,0.20)]",
      border: "border-amber-500/50 text-amber-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8z"/></svg>`,
   },
   anatomy: {
      emoji: "🫀",
      gradient: "from-rose-950/40 via-red-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(244,63,94,0.20)]",
      border: "border-rose-500/50 text-rose-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
   },
   bible: {
      emoji: "📖",
      gradient: "from-amber-950/40 via-amber-900/20 to-slate-950/40",
      glow: "shadow-[0_0_20px_rgba(245,158,11,0.15)]",
      border: "border-amber-500/50 text-amber-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 2v18"/><path d="M12 6v6"/><path d="M10 8h4"/></svg>`,
   },
   "global-politics": {
      emoji: "🌐",
      gradient: "from-blue-950/40 via-slate-900/20 to-emerald-950/40",
      glow: "shadow-[0_0_20px_rgba(59,130,246,0.15)]",
      border: "border-blue-500/50 text-blue-400",
      svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
   },
};

export const DEFAULT_STYLE: {
   emoji: string;
   gradient: string;
   glow: string;
   border: string;
   svg?: string;
} = {
   emoji: "💡",
   gradient: "from-slate-950/40 via-slate-900/30 to-slate-950/40",
   glow: "shadow-[0_0_15px_rgba(255,255,255,0.05)]",
   border: "border-white/20 text-gray-300",
};
