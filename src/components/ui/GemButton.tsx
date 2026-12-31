import React from "react";
import Link from "next/link";

interface GemButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "default" | "card" | "compact" | "voted";
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

function GemSurface({ isVoted }: { isVoted: boolean }) {
  return (
    <>
      <svg
        viewBox="0 0 360 72"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full -z-10"
      >
        <defs>
          <linearGradient id={isVoted ? "gemCoreVoted" : "gemCore"} x1="0%" y1="0%" x2="100%" y2="100%">
            {isVoted ? (
              <>
                <stop offset="0%" stopColor="#3a1a08" />
                <stop offset="50%" stopColor="#692d0d" />
                <stop offset="100%" stopColor="#2a1205" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#ff9b42" />
                <stop offset="38%" stopColor="#ff6a13" />
                <stop offset="72%" stopColor="#d94400" />
                <stop offset="100%" stopColor="#ff7b24" />
              </>
            )}
          </linearGradient>
          <linearGradient id="gemFacetLight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff2d6" stopOpacity={isVoted ? "0.18" : "0.45"} />
            <stop offset="50%" stopColor="#ff6a13" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#2b0a00" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient id="gemMetalCap" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#52525a" />
            <stop offset="50%" stopColor="#1b1b20" />
            <stop offset="100%" stopColor="#0b0b0e" />
          </linearGradient>
        </defs>

        {/* Outer metallic beveled frame */}
        <polygon
          points="28,2 332,2 358,36 332,70 28,70 2,36"
          fill="url(#gemMetalCap)"
          stroke={isVoted ? "#72320f" : "#ff8a3d"}
          strokeWidth="1.5"
          strokeOpacity={isVoted ? "0.7" : "0.85"}
        />

        {/* Inner faceted crystal body */}
        <polygon
          points="42,7 318,7 340,36 318,65 42,65 20,36"
          fill={`url(#${isVoted ? "gemCoreVoted" : "gemCore"})`}
        />

        {/* Internal crystal facet geometry */}
        <polygon
          points="42,7 148,7 110,36 20,36"
          fill="url(#gemFacetLight)"
          opacity="0.7"
        />
        <polygon
          points="148,7 265,7 302,36 182,36"
          fill="#ffba6b"
          opacity={isVoted ? "0.08" : "0.24"}
        />
        <polygon
          points="110,36 182,36 135,65 42,65"
          fill="#5c1600"
          opacity="0.42"
        />
        <polygon
          points="232,36 340,36 318,65 182,65"
          fill="#7a2100"
          opacity="0.35"
        />
        <polyline
          points="20,36 340,36"
          stroke="#ffd4a3"
          strokeWidth="0.75"
          strokeOpacity={isVoted ? "0.15" : "0.35"}
          fill="none"
        />
      </svg>
      <span className="gem-btn__sheen" aria-hidden="true" />
    </>
  );
}

export function GemButton({
  children,
  href,
  onClick,
  type = "button",
  variant = "default",
  disabled = false,
  className = "",
  ariaLabel,
}: GemButtonProps) {
  const isVoted = variant === "voted";
  const sizeClass =
    variant === "card"
      ? "gem-btn--card"
      : variant === "compact"
        ? "gem-btn--compact"
        : "";
  const combined = `gem-btn ${sizeClass} ${className}`.trim();

  const content = (
    <>
      <GemSurface isVoted={isVoted} />
      <span
        className="relative z-10 text-center"
        style={{ textShadow: "0 1px 6px rgba(0, 0, 0, 0.85)" }}
      >
        {children}
      </span>
    </>
  );

  if (href && !disabled) {
    return (
      <Link href={href} className={combined} aria-label={ariaLabel}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={combined}
      aria-label={ariaLabel}
    >
      {content}
    </button>
  );
}
