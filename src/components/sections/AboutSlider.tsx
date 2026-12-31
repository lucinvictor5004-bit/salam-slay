"use client";

import React, { useState } from "react";
import type { AboutSlide } from "@/data/mock-award";
import { CrystalArrowIcon } from "@/components/ui/CrystalIcons";

interface AboutSliderProps {
  slides: AboutSlide[];
}

export function AboutSlider({ slides }: AboutSliderProps) {
  const [index, setIndex] = useState(0);

  if (slides.length === 0) return null;

  const active = slides[index] ?? slides[0];
  if (!active) return null;

  const prev = () => setIndex((i) => (i === 0 ? slides.length - 1 : i - 1));
  const next = () => setIndex((i) => (i === slides.length - 1 ? 0 : i + 1));

  return (
    <section
      id="about"
      className="relative mx-auto max-w-[94rem] px-[1.25rem] py-[4.5rem] md:py-[7rem]"
    >
      <div className="relative flex flex-col items-center text-center">
        {/* Ambient subtle orange core glow behind section */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[22rem] w-[42rem] max-w-full -translate-x-1/2 -translate-y-1/2"
          style={{
            background:
              "radial-gradient(50% 50% at 50% 50%, rgba(255, 106, 19, 0.14) 0%, rgba(0, 0, 0, 0) 75%)",
          }}
        />

        <p className="font-display text-[1rem] md:text-[1.25rem] tracking-[0.12em] uppercase text-[#ff6a13] mb-[0.75rem]">
          {active.eyebrow}
        </p>

        <div className="flex w-full items-center justify-between gap-[1rem] md:gap-[3rem]">
          <button
            type="button"
            onClick={prev}
            aria-label="Предыдущий слайд"
            className="hidden md:flex h-[6.25rem] w-[6.875rem] shrink-0 items-center justify-center transition-transform duration-300 hover:scale-110 cursor-pointer"
          >
            <CrystalArrowIcon direction="left" className="h-[3.5rem] w-[3.5rem]" />
          </button>

          <div className="mx-auto max-w-[58rem] min-h-[12rem] md:min-h-[15rem] flex flex-col items-center justify-center">
            <h2 className="heading-gradient text-[1.95rem] md:text-[3.85rem] leading-[1.04] tracking-[0.06em]">
              {active.title}
            </h2>
            <p className="mt-[1.15rem] max-w-[46rem] text-[0.95rem] md:text-[1.45rem] leading-[1.45] text-[#8a8a8a]">
              {active.description}
            </p>
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Следующий слайд"
            className="hidden md:flex h-[6.25rem] w-[6.875rem] shrink-0 items-center justify-center transition-transform duration-300 hover:scale-110 cursor-pointer"
          >
            <CrystalArrowIcon direction="right" className="h-[3.5rem] w-[3.5rem]" />
          </button>
        </div>

        {/* Slide counter & mobile arrows */}
        <div className="mt-[2rem] flex items-center gap-[1.5rem]">
          <button
            type="button"
            onClick={prev}
            aria-label="Предыдущий слайд"
            className="md:hidden p-2 cursor-pointer"
          >
            <CrystalArrowIcon direction="left" className="h-7 w-7" />
          </button>

          <span className="font-display text-[1.15rem] md:text-[1.4rem] tracking-[0.18em] text-[#8a8a8a]">
            <span className="text-[#ff6a13]">{String(index + 1).padStart(2, "0")}</span> /{" "}
            {String(slides.length).padStart(2, "0")}
          </span>

          <button
            type="button"
            onClick={next}
            aria-label="Следующий слайд"
            className="md:hidden p-2 cursor-pointer"
          >
            <CrystalArrowIcon direction="right" className="h-7 w-7" />
          </button>
        </div>
      </div>
    </section>
  );
}
