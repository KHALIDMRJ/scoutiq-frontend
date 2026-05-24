"use client";

import { FootballPitch } from "@/components/ui/FootballPitch";

/**
 * CSS-animated tactical pitch visual used as the auth screen artwork.
 * The pitch geometry is rendered by FootballPitch; this component overlays
 * pulsing player nodes, a passing trail, and a light sweep — all in pure CSS.
 */
export function AnimatedPitch() {
  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Pitch base */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[140%] -rotate-12 opacity-90">
          <FootballPitch showGrid />
        </div>
      </div>

      {/* Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(7,13,10,0.85)_75%,rgba(7,13,10,1)_100%)]" />

      {/* Light sweep */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-0 -left-1/3 h-full w-1/3 rotate-12 bg-gradient-to-r from-transparent via-[rgba(240,180,41,0.06)] to-transparent animate-pitch-sweep" />
      </div>

      {/* Tactical formation dots */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 800 520"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="dotGoldGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f0b429" stopOpacity="1" />
            <stop offset="60%" stopColor="#f0b429" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#f0b429" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dotGreenGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00E5A0" stopOpacity="1" />
            <stop offset="60%" stopColor="#00E5A0" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#00E5A0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Defenders */}
        {[
          { x: 140, y: 130 },
          { x: 140, y: 260 },
          { x: 140, y: 390 },
        ].map((p, i) => (
          <g key={`d-${i}`} style={{ animation: `pitchPulse 3s ease-in-out ${i * 0.4}s infinite` }}>
            <circle cx={p.x} cy={p.y} r="22" fill="url(#dotGoldGrad)" />
            <circle cx={p.x} cy={p.y} r="5" fill="#f0b429" />
          </g>
        ))}

        {/* Midfielders */}
        {[
          { x: 340, y: 180 },
          { x: 340, y: 340 },
          { x: 420, y: 260 },
        ].map((p, i) => (
          <g key={`m-${i}`} style={{ animation: `pitchPulse 3s ease-in-out ${0.8 + i * 0.4}s infinite` }}>
            <circle cx={p.x} cy={p.y} r="20" fill="url(#dotGreenGrad)" />
            <circle cx={p.x} cy={p.y} r="4.5" fill="#00E5A0" />
          </g>
        ))}

        {/* Attackers */}
        {[
          { x: 600, y: 200 },
          { x: 640, y: 320 },
        ].map((p, i) => (
          <g key={`a-${i}`} style={{ animation: `pitchPulse 3s ease-in-out ${1.8 + i * 0.4}s infinite` }}>
            <circle cx={p.x} cy={p.y} r="22" fill="url(#dotGoldGrad)" />
            <circle cx={p.x} cy={p.y} r="5" fill="#f0b429" />
          </g>
        ))}

        {/* Passing trail */}
        <path
          d="M 140 260 Q 280 200 340 180 T 600 200"
          fill="none"
          stroke="#f0b429"
          strokeWidth="1.5"
          strokeDasharray="4 6"
          opacity="0.5"
          style={{ animation: "pitchDash 6s linear infinite" }}
        />

        {/* Moving ball */}
        <circle r="6" fill="#fff" style={{ animation: "pitchBall 6s ease-in-out infinite" }}>
          <animateMotion
            dur="6s"
            repeatCount="indefinite"
            path="M 140 260 Q 280 200 340 180 T 600 200 T 340 180 T 140 260"
          />
        </circle>
      </svg>

      <style jsx>{`
        @keyframes pitchPulse {
          0%, 100% { opacity: 0.45; transform-origin: center; }
          50% { opacity: 1; }
        }
        @keyframes pitchDash {
          to { stroke-dashoffset: -200; }
        }
        @keyframes pitchSweep {
          0% { transform: translateX(0) rotate(12deg); }
          100% { transform: translateX(500%) rotate(12deg); }
        }
        :global(.animate-pitch-sweep) {
          animation: pitchSweep 7s linear infinite;
        }
      `}</style>
    </div>
  );
}

export default AnimatedPitch;
