"use client";

import React, { useEffect } from "react";
import type { StoredNomination } from "@/lib/store";
import { SalamLogo } from "@/components/brand/SalamLogo";
import { GemButton } from "@/components/ui/GemButton";
import { NomineePortrait } from "@/components/ui/NomineePortrait";
import { CrystalCrownIcon, CrystalStarIcon } from "@/components/ui/CrystalIcons";

interface NominationModalProps {
  nomination: StoredNomination | null;
  votingOpen: boolean;
  votedNomineeId?: string | null;
  onClose: () => void;
  onNextNomination: () => void;
  onVote: (nominationId: string, nomineeId: string) => void;
}

export function NominationModal({
  nomination,
  votingOpen,
  votedNomineeId = null,
  onClose,
  onNextNomination,
  onVote,
}: NominationModalProps) {
  useEffect(() => {
    if (!nomination) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [nomination, onClose]);

  if (!nomination) return null;

  const canVote = votingOpen && nomination.isActive && !votedNomineeId;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="nomination-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 backdrop-blur-xs p-[0.85rem] md:p-[2rem]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full max-h-[92vh] w-full max-w-[106rem] flex-col gap-[1rem] md:gap-[1.5rem]">
        {/* Top panel matching SLAY's two-panel modal architecture */}
        <div className="salam-modal-panel relative flex flex-col md:flex-row md:items-center justify-between gap-[1.25rem] px-[1.5rem] py-[1.5rem] md:px-[2.75rem] md:py-[2rem]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть номинацию"
            className="absolute top-[1rem] right-[1rem] md:top-[1.5rem] md:right-[1.5rem] p-1 transition-transform duration-200 hover:scale-110 cursor-pointer"
          >
            <CrystalStarIcon className="h-[1.6rem] w-[1.6rem] md:h-[2rem] md:w-[2rem] rotate-45" />
          </button>

          <div className="flex flex-col items-center md:items-start text-center md:text-left pr-0 md:pr-[3rem]">
            <SalamLogo variant="modal" />

            <h2
              id="nomination-modal-title"
              className="heading-gradient mt-[1rem] text-[1.45rem] md:text-[2.25rem] leading-[1.1] tracking-[0.06em]"
            >
              НОМИНАЦИЯ «{nomination.title}»
            </h2>

            {nomination.description && (
              <p className="mt-[0.55rem] max-w-[54rem] text-[0.875rem] md:text-[1.25rem] leading-[1.4] text-[#8a8a8a]">
                {nomination.description}
              </p>
            )}

            <div className="mt-[1.25rem] flex flex-wrap items-center justify-center md:justify-start gap-[1.25rem]">
              <GemButton variant="compact" onClick={onNextNomination}>
                СЛЕДУЮЩАЯ НОМИНАЦИЯ
              </GemButton>

              {votedNomineeId && (
                <span className="font-display text-[0.95rem] md:text-[1.25rem] tracking-[0.1em] uppercase text-[#ff8a3d]">
                  Голос принят
                </span>
              )}
              {(!votingOpen || !nomination.isActive) && (
                <span className="font-display text-[0.95rem] md:text-[1.25rem] tracking-[0.1em] uppercase text-[#8a8a8a]">
                  Голосование закрыто
                </span>
              )}
            </div>
          </div>

          <div className="hidden md:flex shrink-0 items-center pr-[3.25rem]">
            {nomination.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={nomination.coverImage}
                alt={nomination.title}
                className="h-[8rem] w-[9rem] object-contain mix-blend-lighten"
              />
            ) : (
              <CrystalCrownIcon className="h-[6.5rem] w-[7.5rem]" />
            )}
          </div>
        </div>

        {/* Bottom scrollable nominees grid — data-lenis-prevent restores native mouse-wheel scrolling */}
        <div
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
          className="salam-modal-panel salam-scroll flex-1 overflow-y-auto overscroll-contain px-[1.5rem] py-[2rem] md:px-[3rem] md:py-[3rem]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-[2rem] gap-y-[2.75rem]">
            {nomination.nominees.map((nominee) => {
              const isSelected = votedNomineeId === nominee.id;
              const isDimmed = Boolean(votedNomineeId) && !isSelected;

              return (
                <article
                  key={nominee.id}
                  className={`group flex flex-col items-center text-center transition-opacity duration-300 ${
                    isDimmed ? "opacity-45" : "opacity-100"
                  } ${isSelected ? "animate-vote-flash" : ""}`}
                >
                  {nominee.videoUrl ? (
                    <div className="relative mx-auto w-[13rem] h-[14rem] md:w-[15rem] md:h-[16rem] overflow-hidden border border-[#ff6a13]/40">
                      <video
                        src={nominee.videoUrl}
                        poster={nominee.image || undefined}
                        controls
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <NomineePortrait
                      src={nominee.image || null}
                      alt={nominee.name}
                      size="modal"
                      isVoted={isSelected}
                    />
                  )}

                  <h3 className="mt-[1rem] font-display text-[1.25rem] md:text-[1.45rem] tracking-[0.08em] uppercase text-white">
                    {nominee.name}
                  </h3>

                  {nominee.description && (
                    <p className="mt-[0.3rem] text-[0.85rem] md:text-[1.05rem] text-[#8a8a8a]">
                      {nominee.description}
                    </p>
                  )}

                  {nominee.audioUrl && (
                    <div className="mt-[0.75rem] w-full max-w-[16rem] border border-[#ff6a13]/45 bg-[#140c08] p-[0.45rem]">
                      <audio
                        controls
                        preload="none"
                        src={nominee.audioUrl}
                        className="h-[2.2rem] w-full"
                      />
                    </div>
                  )}

                  {nominee.link && (
                    <a
                      href={nominee.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-[0.35rem] text-[0.85rem] md:text-[1.05rem] text-[#ff6a13] transition-colors hover:text-[#ff8a3d]"
                    >
                      Ссылка на канал
                    </a>
                  )}

                  <div className="mt-[1.15rem] w-full max-w-[14rem]">
                    {isSelected ? (
                      <div className="flex flex-col items-center">
                        <span className="font-display text-[1rem] md:text-[1.2rem] tracking-[0.1em] uppercase text-[#ff8a3d]">
                          ВЫ ПРОГОЛОСОВАЛИ
                        </span>
                        <div className="status-underline mt-[0.45rem] w-full" />
                      </div>
                    ) : canVote ? (
                      <button
                        type="button"
                        onClick={() => onVote(nomination.id, nominee.id)}
                        className="w-full border border-[#ff6a13]/65 bg-[#140c08] py-[0.65rem] font-display text-[0.95rem] md:text-[1.15rem] tracking-[0.12em] uppercase text-white transition-all duration-200 hover:border-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer"
                      >
                        ГОЛОСОВАТЬ
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
