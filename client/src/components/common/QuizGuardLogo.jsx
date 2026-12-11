import { useId } from 'react';

const SIZE_CONFIG = {
  sm: { box: 'w-9 h-9', text: 'text-lg', tag: 'text-[10px]' },
  md: { box: 'w-11 h-11', text: 'text-xl', tag: 'text-[11px]' },
  lg: { box: 'w-13 h-13 w-12 h-12', text: 'text-2xl', tag: 'text-xs' },
};

/**
 * Reusable QuizGuard brand mark + wordmark with unique per-instance SVG gradient IDs.
 */
export default function QuizGuardLogo({
  size = 'sm',
  variant = 'light',
  showWordmark = true,
  showTagline = false,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const shieldGradId = `qg-shield-${uid}`;
  const accentGradId = `qg-accent-${uid}`;
  const cfg = SIZE_CONFIG[size] || SIZE_CONFIG.sm;

  const isDarkSurface = variant === 'dark';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className={`${cfg.box} shrink-0 rounded-xl shadow-sm shadow-indigo-500/25 flex items-center justify-center relative`}
      >
        <svg viewBox="0 0 48 48" fill="none" className="w-full h-full">
          <defs>
            <linearGradient
              id={shieldGradId}
              x1="4"
              y1="4"
              x2="44"
              y2="44"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#4F46E5" />
              <stop offset="55%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
            <linearGradient
              id={accentGradId}
              x1="12"
              y1="10"
              x2="38"
              y2="38"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* Rounded brand tile */}
          <rect width="48" height="48" rx="13" fill={`url(#${shieldGradId})`} />

          {/* Inner shield silhouette */}
          <path
            d="M24 9.5L36.5 15V23.8C36.5 31.6 31.1 38.2 24 40.4C16.9 38.2 11.5 31.6 11.5 23.8V15L24 9.5Z"
            fill="white"
            fillOpacity="0.14"
            stroke={`url(#${accentGradId})`}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />

          {/* Subtle radar pulse arc */}
          <path
            d="M17.2 18.8C19 16.9 21.4 15.8 24 15.8"
            stroke="#67E8F9"
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.9"
          />

          {/* Crisp verification checkmark */}
          <path
            d="M18.4 24.8L22.3 28.7L30.2 20.4"
            stroke="white"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Live monitoring indicator dot */}
          <circle cx="36.5" cy="11.5" r="3.2" fill="#22D3EE" stroke="#1E1B4B" strokeOpacity="0.25" strokeWidth="1" />
        </svg>
      </div>

      {showWordmark && (
        <div className="leading-none">
          <div className={`font-display font-extrabold tracking-tight ${cfg.text}`}>
            <span className={isDarkSurface ? 'text-white' : 'text-slate-900'}>Quiz</span>
            <span
              className={
                isDarkSurface
                  ? 'bg-gradient-to-r from-cyan-300 via-indigo-200 to-violet-300 bg-clip-text text-transparent'
                  : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 bg-clip-text text-transparent'
              }
            >
              Guard
            </span>
          </div>
          {showTagline && (
            <p
              className={`${cfg.tag} font-medium tracking-wide uppercase mt-0.5 ${
                isDarkSurface ? 'text-indigo-200/80' : 'text-slate-400'
              }`}
            >
              Smart Exam Proctoring
            </p>
          )}
        </div>
      )}
    </div>
  );
}
