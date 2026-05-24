export function Skeleton({
  className = "",
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden rounded-md bg-surface-3 ${className}`}
      {...rest}
    >
      <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.04] to-transparent animate-[skeleton_1.4s_ease-in-out_infinite]" />
      <style>{`@keyframes skeleton{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}`}</style>
    </div>
  );
}

export default Skeleton;
