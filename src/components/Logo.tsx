import { useId } from "react";

/** AN monogram: A and N share one stroke. `dark` = for dark backgrounds. */
export function AnMark({ dark = false, className = "h-8 w-auto" }: { dark?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="-2 0 106 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100">
          <stop offset="0" stopColor="#ff7a1a" />
          <stop offset="1" stopColor="#e0300a" />
        </linearGradient>
        <clipPath id={`c${id}`}>
          <rect x="-10" y="8" width="130" height="84" />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${id})`} fill="none" strokeWidth="13" strokeLinejoin="miter" strokeLinecap="butt">
        <path d="M6 96 L34 4 L62 96" stroke={`url(#g${id})`} />
        <path d="M68 0 V100" stroke={`url(#g${id})`} />
        <path d="M68 4 L98 96" stroke={dark ? "#d4ff3a" : "#14110f"} />
        <path d="M98 0 V100" stroke={`url(#g${id})`} />
      </g>
    </svg>
  );
}

export function Logo({ dark = false, tagline = false }: { dark?: boolean; tagline?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <AnMark dark={dark} className="h-8 w-auto" />
      <span className="flex flex-col leading-none">
        <span className={`text-[21px] font-extrabold tracking-[-0.04em] ${dark ? "text-white" : "text-foreground"}`}>
          <span className="text-brand">AN</span>tech <span className="font-normal">Digital</span>
        </span>
        {tagline && (
          <span className={`mt-1.5 text-[8px] font-semibold uppercase tracking-[0.3em] ${dark ? "text-white/60" : "text-muted"}`}>
            Innovate · Build · Grow
          </span>
        )}
      </span>
    </span>
  );
}
