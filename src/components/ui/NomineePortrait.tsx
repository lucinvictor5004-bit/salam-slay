import React from "react";

interface NomineePortraitProps {
  src?: string | null;
  alt: string;
  size?: "featured" | "standard" | "modal";
  isVoted?: boolean;
  className?: string;
}

export function NomineePortrait({
  src,
  alt,
  size = "standard",
  isVoted = false,
  className = "",
}: NomineePortraitProps) {
  const dimensions =
    size === "featured"
      ? "w-[18rem] h-[19rem] md:w-[23rem] md:h-[24rem]"
      : size === "modal"
        ? "w-[13rem] h-[14rem] md:w-[15rem] md:h-[16rem]"
        : "w-[15rem] h-[16rem] md:w-[19rem] md:h-[20rem]";

  return (
    <div
      className={`relative mx-auto flex items-end justify-center overflow-hidden ${dimensions} ${className}`}
    >
      {/* Warm amber rim backlight behind portrait matching SLAY */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: isVoted
            ? "radial-gradient(55% 58% at 50% 44%, rgba(255, 106, 19, 0.55) 0%, rgba(255, 106, 19, 0.16) 48%, rgba(0, 0, 0, 0) 76%)"
            : "radial-gradient(50% 54% at 50% 44%, rgba(255, 106, 19, 0.34) 0%, rgba(255, 106, 19, 0.08) 46%, rgba(0, 0, 0, 0) 74%)",
        }}
      />

      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="portrait-feathered relative z-10 h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        /* Refined obsidian-and-amber placeholder silhouette until nominee photo is uploaded in /admin */
        <svg
          viewBox="0 0 240 260"
          aria-hidden="true"
          className="portrait-feathered relative z-10 h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        >
          <defs>
            <linearGradient id="silBody" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#2a160c" />
              <stop offset="55%" stopColor="#120905" />
              <stop offset="100%" stopColor="#000000" />
            </linearGradient>
            <linearGradient id="silRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff8a3d" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#ff6a13" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#72320f" stopOpacity="0.6" />
            </linearGradient>
          </defs>
          {/* Head & shoulders silhouette */}
          <circle
            cx="120"
            cy="92"
            r="38"
            fill="url(#silBody)"
            stroke="url(#silRim)"
            strokeWidth="1.4"
          />
          <path
            d="M42 252 C46 184, 78 148, 120 148 C162 148, 194 184, 198 252 Z"
            fill="url(#silBody)"
            stroke="url(#silRim)"
            strokeWidth="1.4"
          />
          {/* Subtle crystal emblem on chest */}
          <polygon
            points="120,174 130,192 120,210 110,192"
            fill="none"
            stroke="#ff6a13"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
        </svg>
      )}
    </div>
  );
}
