"use client";

import React, { useEffect, useState } from "react";
import { GemButton } from "@/components/ui/GemButton";

interface CountdownBannerProps {
  votingOpen: boolean;
  votingEndsAt: string | null;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function getTimeParts(targetIso: string | null): TimeParts {
  if (!targetIso) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: false };
  }
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    expired: false,
  };
}

export function CountdownBanner({ votingOpen, votingEndsAt }: CountdownBannerProps) {
  const [time, setTime] = useState<TimeParts | null>(null);

  useEffect(() => {
    if (!votingOpen || !votingEndsAt) return;
    const tick = () => setTime(getTimeParts(votingEndsAt));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [votingOpen, votingEndsAt]);

  const isClosed = !votingOpen || (Boolean(votingEndsAt) && Boolean(time?.expired));

  const units = [
    { label: "ДНЕЙ", value: time ? String(time.days).padStart(2, "0") : "--" },
    { label: "ЧАСОВ", value: time ? String(time.hours).padStart(2, "0") : "--" },
    { label: "МИНУТ", value: time ? String(time.minutes).padStart(2, "0") : "--" },
    { label: "СЕКУНД", value: time ? String(time.seconds).padStart(2, "0") : "--" },
  ];

  return (
    <section className="mx-auto max-w-[94rem] px-[1.25rem] pt-[3rem] pb-[4.5rem] md:pt-[5rem] md:pb-[6rem]">
      <div className="salam-banner-panel mx-auto flex h-[10.5rem] md:h-[17rem] max-w-[89.5rem] flex-col items-center justify-center px-[1.25rem] text-center">
        {isClosed ? (
          <h2 className="heading-gradient text-[1.6rem] md:text-[3.75rem] leading-[1.05] tracking-[0.12em]">
            ГОЛОСОВАНИЕ ЗАВЕРШЕНО
          </h2>
        ) : votingEndsAt ? (
          <>
            <p className="font-display mb-[0.75rem] md:mb-[1.25rem] text-[0.85rem] md:text-[1.25rem] tracking-[0.22em] uppercase text-[#8a8a8a]">
              ДО ОКОНЧАНИЯ ГОЛОСОВАНИЯ
            </p>
            <div className="flex items-center justify-center gap-[1rem] md:gap-[3.25rem]">
              {units.map((u, idx) => (
                <React.Fragment key={u.label}>
                  <div className="flex flex-col items-center">
                    <span
                      key={u.value}
                      className="countdown-gradient animate-digit-roll inline-block text-[2.2rem] md:text-[5rem] leading-none tracking-[0.06em] tabular-nums"
                    >
                      {u.value}
                    </span>
                    <span className="mt-[0.35rem] md:mt-[0.55rem] text-[0.65rem] md:text-[1rem] tracking-[0.16em] text-[#585858]">
                      {u.label}
                    </span>
                  </div>
                  {idx < units.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="countdown-gradient -mt-[1rem] md:-mt-[1.5rem] text-[1.8rem] md:text-[3.5rem] leading-none"
                    >
                      :
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </>
        ) : (
          <h2 className="heading-gradient text-[1.6rem] md:text-[3.75rem] leading-[1.05] tracking-[0.12em]">
            ГОЛОСОВАНИЕ ОТКРЫТО
          </h2>
        )}
      </div>

      <div className="mt-[2.25rem] md:mt-[3rem] flex justify-center">
        <GemButton href="#nominations">
          {isClosed ? "К НОМИНАЦИЯМ" : "ПЕРЕЙТИ К ГОЛОСОВАНИЮ"}
        </GemButton>
      </div>
    </section>
  );
}
