"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { HeroCrystal3D } from "@/components/brand/HeroCrystal3D";
import { SalamLogo } from "@/components/brand/SalamLogo";
import { GemButton } from "@/components/ui/GemButton";

interface HeroProps {
  votingOpen: boolean;
  dateLabel?: string;
  heroMediaUrl?: string | null;
  heroMediaType?: "image" | "video";
}

export function Hero({
  votingOpen,
  dateLabel = "31.12.26",
  heroMediaUrl = null,
  heroMediaType = "image",
}: HeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const items = section.querySelectorAll<HTMLElement>("[data-hero-reveal]");
      gsap.fromTo(
        items,
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
    }, section);

    return () => ctx.revert();
  }, []);

  const hasCustomMedia = Boolean(heroMediaUrl);
  const isVideo =
    hasCustomMedia &&
    (heroMediaType === "video" || /\.(mp4|webm|ogg)(\?.*)?$/i.test(heroMediaUrl!));

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative flex min-h-[100dvh] md:min-h-[106dvh] w-full flex-col items-center justify-end overflow-hidden bg-black pt-[6rem] pb-[2.25rem] md:pb-[2.75rem]"
    >
      {/* Photorealistic 5-spire ruby-amber crystal CGI key art matching SLAY reference */}
      {!hasCustomMedia && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/hero-crystal-exact.jpg"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-center scale-[1.01]"
          />
        </div>
      )}

      {/* Custom admin-uploaded video/image OR default true 3D WebGL volumetric crystal + orbiting SALAM ring */}
      {hasCustomMedia ? (
        <div className="pointer-events-none absolute inset-0 z-[1]">
          {isVideo ? (
            <video
              src={heroMediaUrl!}
              autoPlay
              muted
              loop
              playsInline
              className="h-full w-full object-cover object-center"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={heroMediaUrl!}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-center"
            />
          )}
        </div>
      ) : (
        <HeroCrystal3D />
      )}

      {/* Top & bottom pitch-black vignettes blending seamlessly into header & next section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3]"
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.08) 20%, rgba(0,0,0,0.08) 68%, rgba(0,0,0,0.9) 90%, #000000 100%)",
        }}
      />

      {/* Bottom Hero Title, Date & Gem CTA (positioned cleanly below the 3D orbiting SALAM ring) */}
      <div className="relative z-10 flex w-full flex-col items-center px-[1.25rem] text-center">
        {hasCustomMedia && (
          <div className="mb-[1.25rem]" data-hero-reveal>
            <SalamLogo variant="hero" />
          </div>
        )}

        <h1
          data-hero-reveal
          className="font-display max-w-[44rem] text-[1.95rem] md:text-[3.25rem] leading-[1.06] tracking-[0.14em] uppercase text-white"
          style={{ textShadow: "var(--shadow-hero-text)" }}
        >
          ГЛАВНАЯ ПРЕМИЯ
          <br />
          СООБЩЕСТВА
        </h1>

        <p
          data-hero-reveal
          className="font-display mt-[0.75rem] md:mt-[0.95rem] text-[1.45rem] md:text-[2.45rem] leading-none tracking-[0.18em] uppercase text-[#fff0e5] md:text-white"
          style={{ textShadow: "var(--shadow-hero-text)" }}
        >
          {dateLabel}
        </p>

        <div className="mt-[1.65rem] md:mt-[2.2rem]" data-hero-reveal>
          <GemButton href="#nominations">
            {votingOpen ? "ГОЛОСОВАТЬ" : "СМОТРЕТЬ НОМИНАЦИИ"}
          </GemButton>
        </div>
      </div>
    </section>
  );
}
