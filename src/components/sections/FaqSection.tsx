"use client";

import React, { useState } from "react";
import type { FaqItem } from "@/data/mock-award";
import { CrystalStarIcon } from "@/components/ui/CrystalIcons";

interface FaqSectionProps {
  items: FaqItem[];
}

export function FaqSection({ items }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <section
      id="faq"
      className="relative z-10 mx-auto max-w-[75rem] px-[1.25rem] pt-[4rem] md:pt-[6rem] pb-[4rem] md:pb-0 md:-mb-[8rem]"
    >
      <h2 className="heading-gradient text-center text-[1.875rem] md:text-[3.75rem] leading-[1.05] tracking-[0.1em] mb-[2.5rem] md:mb-[4rem]">
        ВОПРОС-ОТВЕТ
      </h2>

      <div className="flex flex-col">
        {items.map((item, idx) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className={`radial-border-bottom ${idx === 0 ? "radial-border-top" : ""}`}
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-[1.5rem] py-[1.4rem] md:py-[2.2rem] text-left cursor-pointer group"
              >
                <span className="font-display text-[0.95rem] md:text-[2rem] leading-[1.25] tracking-[0.04em] uppercase text-white transition-colors duration-200 group-hover:text-[#ff8a3d]">
                  {item.question}
                </span>
                <CrystalStarIcon
                  className={`h-[1.35rem] w-[1.35rem] md:h-[2rem] md:w-[2rem] shrink-0 transition-transform duration-400 ${
                    isOpen ? "rotate-45" : "rotate-0"
                  }`}
                />
              </button>

              <div
                className="grid transition-[grid-template-rows,opacity] duration-400 ease-out"
                style={{
                  gridTemplateRows: isOpen ? "1fr" : "0fr",
                  opacity: isOpen ? 1 : 0,
                }}
              >
                <div className="overflow-hidden">
                  <p className="pb-[1.6rem] md:pb-[2.2rem] pr-[2rem] text-[0.9375rem] md:text-[1.45rem] leading-[1.5] text-[#8a8a8a]">
                    {item.answer}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
