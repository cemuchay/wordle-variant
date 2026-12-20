import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles, Trophy, ArrowRight, Play, Flame } from 'lucide-react';
import type { RankedRecommendation } from '../../lib/engagement/types';

export interface VictorySplashOverlayProps {
  score: number; // number of guesses used, e.g. 1 to 6
  maxAttempts?: number; // total attempts allowed, default 6
  targetWord?: string;
  onDismiss: () => void;
  durationSeconds?: number;
  /** Optional #1 personalized continuation picked by Variant Pulse */
  nextRecommendation?: RankedRecommendation | null;
  onLaunchRecommendation?: (rec: RankedRecommendation) => void;
  /** Play-and-go Sprinters receive a faster, snappier celebration */
  isFastPace?: boolean;
}

interface ScoreTheme {
  title: string;
  subtitle: string;
  tierLabel: string;
  gradientText: string;
  badgeBg: string;
  badgeBorder: string;
  badgeGlow: string;
  accentColors: string[];
  fireworksIntensity: 'full' | 'light' | 'clutch';
}

const SCORE_THEMES: Record<number, ScoreTheme> = {
  1: {
    title: 'UNBELIEVABLE!',
    subtitle: 'A legendary hole-in-one guess!',
    tierLabel: 'HOLE IN ONE',
    gradientText: 'from-amber-300 via-rose-400 to-cyan-300',
    badgeBg: 'bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-cyan-500/20',
    badgeBorder: 'border-amber-400/50',
    badgeGlow: 'shadow-[0_0_25px_rgba(251,191,36,0.5)]',
    accentColors: ['#FF0055', '#FF7700', '#FFDD00', '#00FF66', '#00E5FF', '#9D00FF', '#FFFFFF'],
    fireworksIntensity: 'full',
  },
  2: {
    title: 'MAGNIFICENT!',
    subtitle: 'Masterful deduction in just 2 turns!',
    tierLabel: 'MASTER CLASS',
    gradientText: 'from-cyan-300 via-teal-200 to-indigo-300',
    badgeBg: 'bg-cyan-500/20',
    badgeBorder: 'border-cyan-400/50',
    badgeGlow: 'shadow-[0_0_25px_rgba(34,211,238,0.5)]',
    accentColors: ['#00F5D4', '#00BBF9', '#7B2CBF', '#9B5DE5', '#F15BB5', '#FFFFFF'],
    fireworksIntensity: 'full',
  },
  3: {
    title: 'OUTSTANDING!',
    subtitle: 'Sharp mind! Crushed it on turn 3!',
    tierLabel: 'SHARP MIND',
    gradientText: 'from-emerald-300 via-green-200 to-teal-300',
    badgeBg: 'bg-emerald-500/20',
    badgeBorder: 'border-emerald-400/50',
    badgeGlow: 'shadow-[0_0_25px_rgba(52,211,153,0.5)]',
    accentColors: ['#10B981', '#34D399', '#6EE7B7', '#FBBF24', '#06B6D4', '#FFFFFF'],
    fireworksIntensity: 'full',
  },
  4: {
    title: 'GREAT JOB!',
    subtitle: 'Solid victory and clean deduction.',
    tierLabel: 'SOLID WIN',
    gradientText: 'from-amber-300 via-orange-300 to-yellow-200',
    badgeBg: 'bg-amber-500/20',
    badgeBorder: 'border-amber-400/50',
    badgeGlow: 'shadow-[0_0_20px_rgba(251,191,36,0.4)]',
    accentColors: ['#F59E0B', '#FBBF24', '#F97316', '#34D399', '#FFFFFF'],
    fireworksIntensity: 'light',
  },
  5: {
    title: 'WELL DONE!',
    subtitle: 'Patience and persistence paid off.',
    tierLabel: 'WELL PLAYED',
    gradientText: 'from-orange-300 via-rose-300 to-pink-300',
    badgeBg: 'bg-orange-500/20',
    badgeBorder: 'border-orange-400/50',
    badgeGlow: 'shadow-[0_0_20px_rgba(249,115,22,0.4)]',
    accentColors: ['#FB7185', '#F43F5E', '#FB923C', '#F59E0B', '#FFFFFF'],
    fireworksIntensity: 'light',
  },
  6: {
    title: 'CLUTCH WIN!',
    subtitle: 'Down to the final wire — nerves of steel!',
    tierLabel: 'CLUTCH FINISH',
    gradientText: 'from-fuchsia-400 via-purple-300 to-pink-400',
    badgeBg: 'bg-fuchsia-500/20',
    badgeBorder: 'border-fuchsia-400/50',
    badgeGlow: 'shadow-[0_0_25px_rgba(217,70,239,0.5)]',
    accentColors: ['#E879F9', '#D946EF', '#A855F7', '#38BDF8', '#F43F5E', '#FFFFFF'],
    fireworksIntensity: 'clutch',
  },
};

const RAINBOW_SPECTRUM = [
  '#FF0055',
  '#FF5500',
  '#FFCC00',
  '#00FF66',
  '#00E5FF',
  '#7928CA',
  '#FF00EA',
  '#FFFFFF',
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  size: number;
  gravity: number;
  friction: number;
}

interface Rocket {
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  color: string;
  colors: string[];
  trail: { x: number; y: number }[];
}

export const VictorySplashOverlay: React.FC<VictorySplashOverlayProps> = ({
  score,
  maxAttempts = 6,
  targetWord,
  onDismiss,
  durationSeconds,
  nextRecommendation = null,
  onLaunchRecommendation,
  isFastPace = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clampedScore = Math.max(1, Math.min(6, Math.round(score || 1)));
  const isValidScore = score >= 1 && score <= Math.max(6, maxAttempts);
  const theme = SCORE_THEMES[clampedScore] || SCORE_THEMES[4];

  // Adaptive duration: brisk for Sprinters and 4–5/6 wins, celebratory for 1–3/6 & 6/6 Clutch
  const effectiveDuration =
    durationSeconds ??
    (theme.fireworksIntensity === 'full'
      ? isFastPace
        ? 3.2
        : 4.2
      : theme.fireworksIntensity === 'clutch'
        ? isFastPace
          ? 3.0
          : 3.6
        : isFastPace
          ? 2.4
          : 3.0);

  // Single-timer auto-dismiss + Escape shortcut (zero 20Hz React re-renders!)
  useEffect(() => {
    if (!isValidScore) return;
    const dismissTimer = window.setTimeout(() => {
      onDismiss();
    }, effectiveDuration * 1000);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(dismissTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isValidScore, effectiveDuration, onDismiss]);

  // GPU-friendly Canvas Fireworks Layer
  useEffect(() => {
    if (!isValidScore) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles: Particle[] = [];
    const rockets: Rocket[] = [];

    const spawnBurst = (x: number, y: number, colorPool: string[], count = 32) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.2 - 0.1);
        const speed = Math.random() * 5.5 + 2;
        const color = colorPool[Math.floor(Math.random() * colorPool.length)];
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          alpha: 1,
          decay: Math.random() * 0.02 + 0.016,
          size: Math.random() * 2.4 + 1.4,
          gravity: 0.12,
          friction: 0.96,
        });
      }
    };

    const launchRocket = (startX?: number, colorPool?: string[]) => {
      const x = startX !== undefined ? startX : width * 0.15 + Math.random() * (width * 0.7);
      const targetY = height * 0.18 + Math.random() * (height * 0.32);
      const colors = colorPool || (Math.random() > 0.3 ? RAINBOW_SPECTRUM : theme.accentColors);
      const color = colors[Math.floor(Math.random() * colors.length)];
      rockets.push({
        x,
        y: height + 10,
        targetY,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -(Math.random() * 4 + 11),
        color,
        colors,
        trail: [],
      });
    };

    // Tiered opening volley
    if (theme.fireworksIntensity === 'full') {
      launchRocket(width * 0.25, RAINBOW_SPECTRUM);
      launchRocket(width * 0.5, theme.accentColors);
      launchRocket(width * 0.75, RAINBOW_SPECTRUM);
    } else if (theme.fireworksIntensity === 'clutch') {
      launchRocket(width * 0.3, theme.accentColors);
      launchRocket(width * 0.7, theme.accentColors);
    } else {
      spawnBurst(width * 0.5, height * 0.28, theme.accentColors, 28);
    }

    let lastLaunchTime = performance.now();
    const launchIntervalMs =
      theme.fireworksIntensity === 'full'
        ? 680
        : theme.fireworksIntensity === 'clutch'
          ? 950
          : 1800;

    const loop = (timestamp: number) => {
      ctx.clearRect(0, 0, width, height);

      if (theme.fireworksIntensity !== 'light' && timestamp - lastLaunchTime > launchIntervalMs) {
        launchRocket();
        lastLaunchTime = timestamp;
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.15;

        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 5) r.trail.shift();

        ctx.beginPath();
        for (let j = 0; j < r.trail.length; j++) {
          const pt = r.trail[j];
          ctx.strokeStyle = r.color;
          ctx.globalAlpha = (j / r.trail.length) * 0.7;
          ctx.lineWidth = 2;
          if (j === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        ctx.beginPath();
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = 1;
        ctx.arc(r.x, r.y, 2, 0, Math.PI * 2);
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -1) {
          spawnBurst(r.x, r.y, r.colors, theme.fireworksIntensity === 'full' ? 34 : 26);
          rockets.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [isValidScore, theme]);

  if (!isValidScore) {
    return null;
  }

  const badgeText = `${score} / ${maxAttempts} • ${theme.tierLabel}`;
  const hasQuickLaunch = Boolean(nextRecommendation && onLaunchRecommendation);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-black/35 select-none pointer-events-none"
    >
      {/* Main Victory Card */}
      <motion.div
        initial={{ scale: 0.86, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, y: 12, opacity: 0 }}
        transition={{ type: 'spring', damping: 24, stiffness: 300 }}
        className="pointer-events-auto relative z-10 w-[92%] max-w-md mx-auto p-6 sm:p-7 rounded-3xl bg-[#121216]/85 border border-white/15 backdrop-blur-xl shadow-2xl flex flex-col items-center text-center text-white"
      >
        {/* Animated Trophy / Flame Icon */}
        <motion.div
          animate={{
            rotate: [0, -6, 6, -3, 3, 0],
            scale: [1, 1.08, 1],
          }}
          transition={{
            duration: 2.0,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mb-3.5 ${theme.badgeBg} border ${theme.badgeBorder} ${theme.badgeGlow}`}
        >
          {theme.fireworksIntensity === 'clutch' ? (
            <Flame className="w-8 h-8 text-fuchsia-300 drop-shadow-[0_0_12px_rgba(232,121,249,0.8)]" />
          ) : (
            <Trophy className="w-8 h-8 text-yellow-300 drop-shadow-[0_0_12px_rgba(253,224,71,0.8)]" />
          )}
        </motion.div>

        {/* Celebratory Tier Badge */}
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase border mb-2.5 ${theme.badgeBg} ${theme.badgeBorder} text-white/95`}
        >
          <Sparkles className="w-3 h-3 text-yellow-300" />
          <span>{badgeText}</span>
        </div>

        {/* Main Victory Title */}
        <h1
          className={`text-3xl sm:text-4xl font-black tracking-tight uppercase bg-gradient-to-r ${theme.gradientText} bg-clip-text text-transparent mb-1.5`}
        >
          {theme.title}
        </h1>

        <p className="text-xs sm:text-sm text-white/70 font-medium mb-4 max-w-xs">
          {theme.subtitle}
        </p>

        {/* Target Word Display */}
        {targetWord && (
          <div className="mb-4 px-3.5 py-1.5 rounded-xl bg-white/[0.06] border border-white/10 text-xs text-white/75">
            Word:{' '}
            <span className="font-black tracking-widest text-yellow-300 uppercase">
              {targetWord}
            </span>
          </div>
        )}

        {/* Peak-Dopamine 1-Tap Continuation CTA + View Stats */}
        <div className="w-full flex flex-col gap-2">
          {hasQuickLaunch && nextRecommendation && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                onLaunchRecommendation?.(nextRecommendation);
                onDismiss();
              }}
              className="w-full flex items-center justify-between gap-2.5 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_24px_rgba(16,185,129,0.35)] border border-emerald-200/40 transition-all cursor-pointer text-left"
            >
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-900/75 leading-none mb-0.5">
                  Up Next · {nextRecommendation.badgeText || nextRecommendation.ctaLabel}
                </span>
                <span className="block truncate">{nextRecommendation.title}</span>
              </div>
              <span className="w-8 h-8 rounded-xl bg-slate-950/15 flex items-center justify-center shrink-0">
                <Play className="w-4 h-4 fill-current" />
              </span>
            </motion.button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            className={
              hasQuickLaunch
                ? 'w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-2xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-white/85 font-semibold text-xs transition-all active:scale-98 cursor-pointer'
                : 'w-full flex items-center justify-center gap-2 py-3 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white font-bold text-sm shadow-[0_0_20px_rgba(16,185,129,0.4)] border border-emerald-300/30 transition-all cursor-pointer'
            }
          >
            <span>See Results &amp; Stats</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Zero-Re-Render GPU Auto-Dismiss Progress Bar */}
        <div className="w-full mt-3.5">
          <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full w-full origin-left bg-gradient-to-r from-yellow-400 via-pink-500 to-cyan-400 rounded-full"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: effectiveDuration, ease: 'linear' }}
            />
          </div>
        </div>
      </motion.div>

      {/* Dynamic Canvas Fireworks Layer */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none w-full h-full z-20" />

      {/* Top-Right Close Button */}
      <div className="absolute top-4 right-4 z-30 pointer-events-auto">
        <button
          type="button"
          onClick={onDismiss}
          className="group flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white/80 hover:text-white border border-white/20 backdrop-blur-lg shadow-lg transition-all duration-200 cursor-pointer"
          title="Skip to results (Esc)"
          aria-label="Close victory splash"
        >
          <X className="w-5 h-5 transition-transform group-hover:rotate-90 duration-300" />
        </button>
      </div>
    </motion.div>
  );
};
export default VictorySplashOverlay;
