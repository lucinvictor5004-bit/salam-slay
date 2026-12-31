import React, { useId } from "react";

interface SalamWordmarkSvgProps {
  className?: string;
  variant?: "crystal" | "amber";
  glow?: boolean;
}

const LETTER_PATHS = [
  // S — wide slanted aggressive beveled S
  "M32 14 H126 L116 38 H54 L48 52 H112 L100 106 H6 L16 82 H80 L86 68 H22 L32 14 Z",
  // A — wide slanted angular A with sharp diagonal notch
  "M174 14 H222 L248 106 H214 L208 84 H158 L146 106 H112 L174 14 Z M172 62 H202 L193 34 L172 62 Z",
  // L — wide slanted L with sharp beveled foot
  "M276 14 H310 L294 82 H362 L352 106 H254 L276 14 Z",
  // A — second wide slanted angular A
  "M424 14 H472 L498 106 H464 L458 84 H408 L396 106 H362 L424 14 Z M422 62 H452 L443 34 L422 62 Z",
  // M — wide slanted M with razor-sharp center V
  "M524 14 H562 L572 58 L602 14 H638 L616 106 H584 L597 48 L568 90 H552 L542 48 L528 106 H498 L524 14 Z",
];

/**
 * Custom hand-crafted SLAY-inspired SALAM wordmark styled as faceted molten crystal
 * with internal refraction planes, specular highlights, and beveled crystal rims.
 */
export function SalamWordmarkSvg({
  className = "h-12 w-auto",
  variant = "crystal",
  glow = false,
}: SalamWordmarkSvgProps) {
  const uid = useId().replace(/:/g, "");
  const clipId = `salam-clip-${uid}`;
  const gradBaseId = `salam-base-${uid}`;
  const gradFacetId = `salam-facet-${uid}`;
  const gradRimId = `salam-rim-${uid}`;

  const isAmber = variant === "amber";

  return (
    <svg
      viewBox="0 0 640 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="SALAM"
      className={className}
      style={
        glow
          ? {
              filter:
                "drop-shadow(0 0 10px rgba(255, 224, 178, 0.55)) drop-shadow(0 0 26px rgba(255, 106, 19, 0.85))",
            }
          : undefined
      }
    >
      <defs>
        <clipPath id={clipId}>
          {LETTER_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </clipPath>

        <linearGradient id={gradBaseId} x1="0%" y1="0%" x2="0%" y2="100%">
          {isAmber ? (
            <>
              <stop offset="0%" stopColor="#ffd18c" />
              <stop offset="32%" stopColor="#ff7b24" />
              <stop offset="68%" stopColor="#c43400" />
              <stop offset="100%" stopColor="#4f0d00" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="36%" stopColor="#ffe1bd" />
              <stop offset="66%" stopColor="#ff8a3d" />
              <stop offset="100%" stopColor="#c93b00" />
            </>
          )}
        </linearGradient>

        <linearGradient id={gradFacetId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="45%" stopColor="#ff9b42" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#260500" stopOpacity="0.55" />
        </linearGradient>

        <linearGradient id={gradRimId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff4df" />
          <stop offset="50%" stopColor="#ff943b" />
          <stop offset="100%" stopColor="#8c2300" />
        </linearGradient>
      </defs>

      {/* Base crystal gradient fill */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="640" height="120" fill={`url(#${gradBaseId})`} />

        {/* Faceted internal crystal refraction planes */}
        <polygon points="0,0 165,0 110,64 0,48" fill={`url(#${gradFacetId})`} />
        <polygon points="165,0 320,0 260,72 110,64" fill="#fff3dc" opacity="0.28" />
        <polygon points="320,0 495,0 435,66 260,72" fill={`url(#${gradFacetId})`} />
        <polygon points="495,0 640,0 640,58 435,66" fill="#fff3dc" opacity="0.26" />

        {/* Lower dark obsidian-ruby refraction facets */}
        <polygon points="0,48 110,64 75,120 0,120" fill="#3a0800" opacity="0.45" />
        <polygon points="110,64 260,72 225,120 75,120" fill="#5e1200" opacity="0.32" />
        <polygon points="260,72 435,66 395,120 225,120" fill="#3a0800" opacity="0.45" />
        <polygon points="435,66 640,58 640,120 395,120" fill="#5e1200" opacity="0.38" />

        {/* Razor specular crystal highlight ridge */}
        <polyline
          points="0,56 110,64 260,72 435,66 640,58"
          stroke="#fff6e8"
          strokeWidth="2.2"
          strokeOpacity="0.6"
          fill="none"
        />
      </g>

      {/* Sharp faceted crystal rim stroke */}
      {LETTER_PATHS.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke={`url(#${gradRimId})`}
          strokeWidth="2.2"
          strokeLinejoin="miter"
        />
      ))}
    </svg>
  );
}
