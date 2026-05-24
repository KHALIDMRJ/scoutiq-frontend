export function ScoutAvatar({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex items-center justify-center rounded-full bg-gradient-to-br from-pitch-light to-pitch ring-1 ring-gold/30"
      style={{ width: size, height: size }}
    >
      <span className="absolute inset-0 rounded-full bg-gold/10 blur-md" />
      <svg
        viewBox="0 0 24 24"
        width={size * 0.6}
        height={size * 0.6}
        className="relative text-gold"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3l3 5.5L20.5 10 16.5 14 17.5 19.5 12 16.5 6.5 19.5 7.5 14 3.5 10 9 8.5z" />
      </svg>
    </span>
  );
}

export default ScoutAvatar;
