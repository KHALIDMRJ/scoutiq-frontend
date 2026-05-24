export function PitchPattern({
  className,
  opacity = 0.08,
}: {
  className?: string;
  opacity?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      style={{ opacity }}
    >
      <defs>
        <linearGradient id="pitch-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f5c2e" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#070d0a" stopOpacity="0" />
        </linearGradient>
        <pattern
          id="pitch-stripes"
          x="0"
          y="0"
          width="160"
          height="900"
          patternUnits="userSpaceOnUse"
        >
          <rect width="160" height="900" fill="#0a3d1f" fillOpacity="0" />
          <rect x="0" width="80" height="900" fill="#ffffff" fillOpacity="0.012" />
        </pattern>
      </defs>

      <rect width="1600" height="900" fill="url(#pitch-stripes)" />

      <g
        fill="none"
        stroke="#0f5c2e"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.95"
      >
        <rect x="40" y="60" width="1520" height="780" />
        <line x1="800" y1="60" x2="800" y2="840" />
        <circle cx="800" cy="450" r="100" />
        <circle cx="800" cy="450" r="3" fill="#0f5c2e" stroke="none" />

        <rect x="40" y="220" width="220" height="460" />
        <rect x="40" y="310" width="80" height="280" />
        <circle cx="190" cy="450" r="3" fill="#0f5c2e" stroke="none" />
        <path d="M 260 380 A 90 90 0 0 1 260 520" />

        <rect x="1340" y="220" width="220" height="460" />
        <rect x="1480" y="310" width="80" height="280" />
        <circle cx="1410" cy="450" r="3" fill="#0f5c2e" stroke="none" />
        <path d="M 1340 380 A 90 90 0 0 0 1340 520" />

        <path d="M 40 75 A 15 15 0 0 1 55 60" />
        <path d="M 1545 60 A 15 15 0 0 1 1560 75" />
        <path d="M 1560 825 A 15 15 0 0 1 1545 840" />
        <path d="M 55 840 A 15 15 0 0 1 40 825" />
      </g>

      <rect width="1600" height="900" fill="url(#pitch-grad)" />
    </svg>
  );
}
