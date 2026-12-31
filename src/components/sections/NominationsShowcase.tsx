"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { StoredNomination } from "@/lib/store";
import { GemButton } from "@/components/ui/GemButton";
import { NomineePortrait } from "@/components/ui/NomineePortrait";
import { CrystalArrowIcon } from "@/components/ui/CrystalIcons";

interface NominationsShowcaseProps {
  nominations: StoredNomination[];
  votingOpen: boolean;
  votesByNomination: Record<string, string>;
  onOpenNomination: (nomination: StoredNomination) => void;
}

export function NominationsShowcase({
  nominations,
  votingOpen,
  votesByNomination,
  onOpenNomination,
}: NominationsShowcaseProps) {
  const featured = nominations.filter((n) => n.isFeatured).slice(0, 5);
  const carouselItems = nominations.filter(
    (n) => !featured.some((f) => f.id === n.id)
  );
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);

  useEffect(() => {
    const updateVisible = () => {
      setVisibleCount(window.innerWidth < 768 ? 1 : 3);
    };
    updateVisible();
    window.addEventListener("resize", updateVisible);
    return () => window.removeEventListener("resize", updateVisible);
  }, []);

  const maxIndex = Math.max(0, carouselItems.length - visibleCount);
  const safeIdx = Math.min(carouselIdx, maxIndex);

  const votedCount = Object.keys(votesByNomination).length;
  const totalCount = nominations.length;
  const progressPercent = totalCount > 0 ? Math.round((votedCount / totalCount) * 100) : 0;

  const prevCarousel = () =>
    setCarouselIdx((i) => (i <= 0 ? maxIndex : i - 1));
  const nextCarousel = () =>
    setCarouselIdx((i) => (i >= maxIndex ? 0 : i + 1));

  return (
    <section id="nominations" className="mx-auto max-w-[96rem] px-[1.25rem] py-[4rem] md:py-[6rem]">
      {/* Section Heading */}
      <div className="mx-auto max-w-[54rem] text-center">
        <h2 className="heading-gradient text-[1.95rem] md:text-[3.85rem] leading-[1.04] tracking-[0.06em]">
          НОМИНАЦИИ SALAM 2026
        </h2>
        <p className="mt-[0.85rem] text-[0.95rem] md:text-[1.45rem] leading-[1.4] text-[#8a8a8a]">
          {votingOpen
            ? "Выбери фаворита в каждой номинации. Результаты скрыты до церемонии награждения."
            : "Голосование закрыто. Ознакомьтесь со списком номинаций и участников."}
        </p>

        {/* Voting progress indicator */}
        {totalCount > 0 && (
          <div className="mx-auto mt-[2rem] max-w-[34rem]">
            <div className="flex items-center justify-between text-[0.85rem] md:text-[1.15rem] tracking-[0.08em] uppercase text-[#8a8a8a] mb-[0.6rem]">
              <span>ПРОГРЕСС ГОЛОСОВАНИЯ</span>
              <span className="text-[#ff8a3d]">
                {votedCount} ИЗ {totalCount}
              </span>
            </div>
            <div className="h-[0.25rem] w-full bg-[#141419] overflow-hidden">
              <div
                className="h-full transition-all duration-500 ease-out"
                style={{
                  width: `${progressPercent}%`,
                  background: "linear-gradient(90deg, #c94a00 0%, #ff6a13 60%, #ff8a3d 100%)",
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Featured 6-column Grid: 2 large (span 3) + 3 standard (span 2) matching SLAY */}
      <div className="mt-[4rem] md:mt-[5.5rem] grid grid-cols-1 md:grid-cols-6 gap-x-[2.5rem] md:gap-x-[3.5625rem] gap-y-[4rem] md:gap-y-[5rem]">
        {featured.map((nomination, idx) => {
          const isLarge = idx < 2;
          const votedNomineeId = votesByNomination[nomination.id];
          const votedNominee = nomination.nominees.find((n) => n.id === votedNomineeId);
          const hasEmblem = Boolean(nomination.coverImage);
          const leadImage =
            nomination.coverImage ||
            votedNominee?.image ||
            nomination.nominees[0]?.image ||
            null;

          return (
            <article
              key={nomination.id}
              className={`group flex flex-col items-center text-center ${
                isLarge ? "md:col-span-3" : "md:col-span-2"
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenNomination(nomination)}
                className="w-full cursor-pointer"
                aria-label={`Открыть номинацию ${nomination.title}`}
              >
                {hasEmblem ? (
                  <div
                    className={`relative mx-auto flex items-center justify-center ${
                      isLarge
                        ? "h-[19rem] w-[20rem] md:h-[24rem] md:w-[26rem]"
                        : "h-[16rem] w-[17rem] md:h-[20rem] md:w-[22rem]"
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "radial-gradient(50% 50% at 50% 50%, rgba(255, 106, 19, 0.28) 0%, rgba(0, 0, 0, 0) 72%)",
                      }}
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={nomination.coverImage!}
                      alt={nomination.title}
                      loading="lazy"
                      className="relative z-10 max-h-full max-w-full object-contain mix-blend-lighten transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                    />
                  </div>
                ) : (
                  <NomineePortrait
                    src={leadImage}
                    alt={nomination.title}
                    size={isLarge ? "featured" : "standard"}
                    isVoted={Boolean(votedNominee)}
                  />
                )}
              </button>

              <h3
                className={`heading-gradient mt-[1.25rem] leading-[1.05] tracking-[0.08em] ${
                  isLarge
                    ? "text-[1.6rem] md:text-[3.4rem]"
                    : "text-[1.45rem] md:text-[2.2rem]"
                }`}
              >
                {nomination.title}
              </h3>

              <p className="mt-[0.5rem] min-h-[1.6rem] text-[0.9rem] md:text-[1.35rem] text-[#8a8a8a]">
                {votedNominee ? (
                  <span className="text-[#ff8a3d]">Ваш выбор: {votedNominee.name}</span>
                ) : (
                  `${nomination.nominees.length} номинантов`
                )}
              </p>

              <div className="mt-[1.4rem] flex flex-col items-center gap-[0.75rem]">
                <GemButton
                  variant={votedNominee ? "voted" : "card"}
                  onClick={() => onOpenNomination(nomination)}
                >
                  {votedNominee
                    ? "ГОЛОС ПРИНЯТ"
                    : votingOpen && nomination.isActive
                      ? "ГОЛОСОВАТЬ"
                      : "СМОТРЕТЬ"}
                </GemButton>

                <Link
                  href={`/nominations/${nomination.slug}`}
                  className="text-[0.8rem] md:text-[1rem] tracking-[0.1em] uppercase text-[#585858] transition-colors hover:text-[#ff6a13]"
                >
                  Страница номинации
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {/* Other Nominations Carousel matching SLAY's .nominations--carousel */}
      {carouselItems.length > 0 && (
        <div className="mt-[6rem] md:mt-[8rem]">
          <div className="flex flex-col items-center text-center mb-[3rem] md:mb-[4rem]">
            <h3 className="heading-gradient text-[1.625rem] md:text-[3rem] leading-[1.05] tracking-[0.1em]">
              ДРУГИЕ НОМИНАЦИИ
            </h3>

            <div className="mt-[1.5rem] flex items-center gap-[2rem]">
              <button
                type="button"
                onClick={prevCarousel}
                aria-label="Предыдущие номинации"
                className="p-2 transition-transform hover:scale-110 cursor-pointer"
              >
                <CrystalArrowIcon direction="left" className="h-[2.25rem] w-[2.25rem] md:h-[2.75rem] md:w-[2.75rem]" />
              </button>

              <span className="font-display text-[1.15rem] md:text-[1.5rem] tracking-[0.18em] text-[#8a8a8a]">
                <span
                  key={safeIdx}
                  className="animate-digit-roll inline-block text-[#ff6a13]"
                >
                  {String(safeIdx + 1).padStart(2, "0")}
                </span>{" "}
                / {String(maxIndex + 1).padStart(2, "0")}
              </span>

              <button
                type="button"
                onClick={nextCarousel}
                aria-label="Следующие номинации"
                className="p-2 transition-transform hover:scale-110 cursor-pointer"
              >
                <CrystalArrowIcon direction="right" className="h-[2.25rem] w-[2.25rem] md:h-[2.75rem] md:w-[2.75rem]" />
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden">
            {/* Subtle SLAY-style left/right edge vignette fade on desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden md:block w-[4rem]"
              style={{
                background: "linear-gradient(90deg, #000000 0%, rgba(0,0,0,0) 100%)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden md:block w-[4rem]"
              style={{
                background: "linear-gradient(270deg, #000000 0%, rgba(0,0,0,0) 100%)",
              }}
            />

            <div
              className="flex will-change-transform transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `translate3d(-${(safeIdx * 100) / visibleCount}%, 0, 0)`,
              }}
            >
              {carouselItems.map((nomination) => {
                const votedNomineeId = votesByNomination[nomination.id];
                const votedNominee = nomination.nominees.find((n) => n.id === votedNomineeId);

                return (
                  <article
                    key={nomination.id}
                    className="group flex shrink-0 flex-col items-center px-[1rem] md:px-[1.5rem] text-center"
                    style={{ width: `${100 / visibleCount}%` }}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenNomination(nomination)}
                      className="w-full cursor-pointer"
                    >
                      {nomination.coverImage ? (
                        <div className="relative mx-auto flex h-[16rem] w-[17rem] md:h-[20rem] md:w-[22rem] items-center justify-center">
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0"
                            style={{
                              background:
                                "radial-gradient(50% 50% at 50% 50%, rgba(255, 106, 19, 0.25) 0%, rgba(0, 0, 0, 0) 72%)",
                            }}
                          />
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={nomination.coverImage}
                            alt={nomination.title}
                            loading="lazy"
                            className="relative z-10 max-h-full max-w-full object-contain mix-blend-lighten transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                          />
                        </div>
                      ) : (
                        <NomineePortrait
                          src={votedNominee?.image || null}
                          alt={nomination.title}
                          size="standard"
                          isVoted={Boolean(votedNominee)}
                        />
                      )}
                    </button>

                    <h4 className="heading-gradient mt-[1.25rem] text-[1.375rem] md:text-[2rem] leading-[1.08] tracking-[0.08em]">
                      {nomination.title}
                    </h4>

                    <p className="mt-[0.45rem] text-[0.9rem] md:text-[1.25rem] text-[#8a8a8a]">
                      {votedNominee ? (
                        <span className="text-[#ff8a3d]">Ваш выбор: {votedNominee.name}</span>
                      ) : (
                        `${nomination.nominees.length} номинантов`
                      )}
                    </p>

                    <div className="mt-[1.25rem] flex flex-col items-center gap-[0.65rem]">
                      <GemButton
                        variant={votedNominee ? "voted" : "compact"}
                        onClick={() => onOpenNomination(nomination)}
                      >
                        {votedNominee
                          ? "ГОЛОС ПРИНЯТ"
                          : votingOpen && nomination.isActive
                            ? "ГОЛОСОВАТЬ"
                            : "СМОТРЕТЬ"}
                      </GemButton>
                      <Link
                        href={`/nominations/${nomination.slug}`}
                        className="text-[0.8rem] md:text-[0.95rem] tracking-[0.1em] uppercase text-[#585858] transition-colors hover:text-[#ff6a13]"
                      >
                        Страница номинации
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
