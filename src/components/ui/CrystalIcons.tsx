import React from "react";

export function CrystalStarIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path
        d="M16 1L19.5 12.5L31 16L19.5 19.5L16 31L12.5 19.5L1 16L12.5 12.5L16 1Z"
        fill="url(#crystalStarGrad)"
        stroke="#ff8a3d"
        strokeWidth="1"
      />
      <defs>
        <linearGradient id="crystalStarGrad" x1="16" y1="1" x2="16" y2="31" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff9b42" />
          <stop offset="0.55" stopColor="#ff6a13" />
          <stop offset="1" stopColor="#7a2400" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CrystalCrownIcon({ className = "w-16 h-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 80" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="crownOrange" x1="48" y1="4" x2="48" y2="74" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffb35c" />
          <stop offset="0.45" stopColor="#ff6a13" />
          <stop offset="1" stopColor="#8f2900" />
        </linearGradient>
      </defs>
      <polygon points="48,4 60,40 48,66 36,40" fill="url(#crownOrange)" stroke="#ffd09b" strokeWidth="1" />
      <polygon points="24,18 40,48 34,68 14,46" fill="url(#crownOrange)" opacity="0.88" stroke="#ff8a3d" strokeWidth="0.9" />
      <polygon points="72,18 82,46 62,68 56,48" fill="url(#crownOrange)" opacity="0.88" stroke="#ff8a3d" strokeWidth="0.9" />
      <polygon points="10,36 28,68 18,74 4,52" fill="#b83800" stroke="#ff6a13" strokeWidth="0.8" />
      <polygon points="86,36 92,52 78,74 68,68" fill="#b83800" stroke="#ff6a13" strokeWidth="0.8" />
      <polygon points="18,74 78,74 72,66 24,66" fill="#2b1208" stroke="#ff8a3d" strokeWidth="1" />
    </svg>
  );
}

export function CrystalArrowIcon({
  direction = "right",
  className = "w-10 h-10",
}: {
  direction?: "left" | "right";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`${direction === "left" ? "rotate-180" : ""} ${className}`}
    >
      <polygon
        points="12,6 38,24 12,42 20,24"
        fill="url(#arrowGemGrad)"
        stroke="#ff8a3d"
        strokeWidth="1.2"
      />
      <defs>
        <linearGradient id="arrowGemGrad" x1="12" y1="6" x2="38" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff9b42" />
          <stop offset="0.55" stopColor="#ff6a13" />
          <stop offset="1" stopColor="#5c1b00" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function TelegramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M21.4 3.6c.4-.2.8.1.7.6l-3.1 15.1c-.1.5-.6.7-1 .4l-4.7-3.5-2.3 2.2c-.3.3-.8.1-.8-.3v-3.2l8.5-7.7c.2-.2 0-.4-.2-.3L8 13.5 3.3 12c-.5-.2-.5-.8 0-1l18.1-7.4Z" />
    </svg>
  );
}

export function VkIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.16 17.5c-5.47 0-8.6-3.75-8.73-10h2.75c.09 4.58 2.11 6.53 3.71 6.93V7.5h2.59v3.95c1.58-.17 3.24-1.97 3.8-3.95h2.59c-.43 2.44-2.23 4.24-3.51 4.98 1.28.6 3.33 2.17 4.11 5.02h-2.85c-.61-1.91-2.13-3.39-4.17-3.59v3.59h-.29Z" />
    </svg>
  );
}
