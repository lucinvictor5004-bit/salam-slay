import React from "react";
import { SalamWordmarkSvg } from "@/components/brand/SalamWordmarkSvg";

interface SalamLogoProps {
  variant?: "header" | "hero" | "footer" | "modal";
  className?: string;
}

/**
 * Modular SALAM wordmark using custom crystal-faceted SLAY-style geometric lettering.
 */
export function SalamLogo({ variant = "header", className = "" }: SalamLogoProps) {
  if (variant === "hero") {
    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`} aria-label="SALAM">
        <SalamWordmarkSvg className="h-[4.2rem] md:h-[7.5rem] w-auto" variant="crystal" glow />
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`} aria-label="SALAM">
        <SalamWordmarkSvg className="h-[3.2rem] md:h-[6.2rem] w-auto" variant="amber" glow />
      </div>
    );
  }

  if (variant === "modal") {
    return (
      <span
        className={`inline-flex items-center gap-[0.55rem] border border-[#ff6a13]/75 px-[1rem] py-[0.35rem] rounded-full bg-black/85 ${className}`}
      >
        <SalamWordmarkSvg className="h-[1rem] w-auto" variant="crystal" />
        <span className="w-[0.5rem] h-[0.5rem] rounded-full bg-[#ff6a13] shadow-[0_0_0.6rem_#ff6a13]" />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-[0.6rem] border-[1.5px] border-[#ff6a13] px-[1.25rem] py-[0.35rem] rounded-full bg-black transition-shadow duration-300 hover:shadow-[0_0_1.2rem_rgba(255,106,19,0.45)] ${className}`}
    >
      <SalamWordmarkSvg className="h-[1.1rem] md:h-[1.25rem] w-auto" variant="crystal" />
      <span className="w-[0.65rem] h-[0.65rem] rounded-full bg-[#ff6a13] shadow-[0_0_0.75rem_#ff6a13]" />
    </span>
  );
}
