"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { AdminResultsData } from "@/lib/store";
import { SalamLogo } from "@/components/brand/SalamLogo";
import { NomineePortrait } from "@/components/ui/NomineePortrait";
import { HeroEmbersCanvas } from "@/components/motion/HeroEmbersCanvas";

type ShowNomination = AdminResultsData["nominations"][number];

type SlideStep =
  | { type: "INTRO" }
  | { type: "NOM_SPLASH"; nomIdx: number }
  | { type: "NOMINEE_SPOTLIGHT"; nomIdx: number; finalistIdx: number }
  | { type: "DRUMROLL"; nomIdx: number }
  | { type: "WINNER"; nomIdx: number }
  | { type: "FINAL" };

interface CeremonyShowClientProps {
  nominations: ShowNomination[];
  showPercentagesDefault: boolean;
  ceremonyDateLabel: string;
}

export function CeremonyShowClient({
  nominations,
  showPercentagesDefault,
  ceremonyDateLabel,
}: CeremonyShowClientProps) {
  const [showPercentages, setShowPercentages] = useState(showPercentagesDefault);
  const [blackout, setBlackout] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [preloadPct, setPreloadPct] = useState(0);
  const [flashKey, setFlashKey] = useState(0);
  const [videoFinished, setVideoFinished] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Keep ONLY Top-4 most-voted finalists per nomination.
  // Order finalists alphabetically during spotlight & drumroll so the winner stays a surprise!
  const finalistsByNom = useMemo(() => {
    return nominations.map((nom) => {
      const top4 = nom.nominees.slice(0, 4);
      const winner = top4[0] ?? null;
      const displayOrder = [...top4].sort((a, b) => a.name.localeCompare(b.name, "ru"));
      return {
        ...nom,
        top4: displayOrder,
        winner,
      };
    });
  }, [nominations]);

  // Sequence: INTRO -> [NOM_SPLASH -> NOMINEE_SPOTLIGHT (1..4 fullscreen) -> DRUMROLL -> WINNER] -> FINAL
  const steps = useMemo<SlideStep[]>(() => {
    const seq: SlideStep[] = [{ type: "INTRO" }];
    finalistsByNom.forEach((nom, nomIdx) => {
      seq.push({ type: "NOM_SPLASH", nomIdx });
      nom.top4.forEach((_m, finalistIdx) => {
        seq.push({ type: "NOMINEE_SPOTLIGHT", nomIdx, finalistIdx });
      });
      seq.push({ type: "DRUMROLL", nomIdx });
      seq.push({ type: "WINNER", nomIdx });
    });
    seq.push({ type: "FINAL" });
    return seq;
  }, [finalistsByNom]);

  const current = steps[stepIdx] ?? { type: "INTRO" };
  const activeNom =
    "nomIdx" in current ? (finalistsByNom[current.nomIdx] ?? null) : null;
  const spotlightFinalist =
    current.type === "NOMINEE_SPOTLIGHT" && activeNom
      ? (activeNom.top4[current.finalistIdx] ?? null)
      : null;
  const winner = activeNom?.winner ?? null;

  // Lock advancing while a spotlight nominee video is actively playing until it finishes
  useEffect(() => {
    if (current.type === "NOMINEE_SPOTLIGHT" && spotlightFinalist?.videoUrl) {
      setVideoFinished(false);
    } else {
      setVideoFinished(true);
    }
  }, [stepIdx, current.type, spotlightFinalist?.videoUrl]);

  // Preload all nominee images & cover emblems for offline ceremony reliability
  useEffect(() => {
    const urls = new Set<string>(["/brand/hero-crystal-exact.jpg", "/brand/footer-cave.jpg"]);
    for (const nom of finalistsByNom) {
      if (nom.coverImage) urls.add(nom.coverImage);
      for (const m of nom.top4) {
        if (m.image) urls.add(m.image);
      }
    }
    const list = Array.from(urls);
    if (list.length === 0) {
      setPreloadPct(100);
      return;
    }
    let loaded = 0;
    list.forEach((url) => {
      const img = new window.Image();
      const done = () => {
        loaded += 1;
        setPreloadPct(Math.round((loaded / list.length) * 100));
      };
      img.onload = done;
      img.onerror = done;
      img.src = url;
    });
  }, [finalistsByNom]);

  const goNext = useCallback(
    (force = false) => {
      if (!force && !videoFinished) return;
      setBlackout(false);
      setStepIdx((prev) => {
        const next = Math.min(steps.length - 1, prev + 1);
        if (steps[next]?.type === "WINNER") {
          setFlashKey((k) => k + 1);
        }
        return next;
      });
    },
    [steps, videoFinished]
  );

  const goPrev = useCallback(() => {
    setBlackout(false);
    setVideoFinished(true);
    setStepIdx((prev) => Math.max(0, prev - 1));
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        goNext(false);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "b" || e.key === "B" || e.key === "и" || e.key === "И") {
        e.preventDefault();
        setBlackout((b) => !b);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, toggleFullscreen]);

  const exportSlidePng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1920;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 1920, 1080);

    const grad = ctx.createRadialGradient(960, 540, 80, 960, 540, 760);
    grad.addColorStop(0, "rgba(255, 106, 19, 0.35)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1920, 1080);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ff8a3d";
    ctx.font = "42px Georgia, serif";
    ctx.fillText(`SALAM AWARDS · ${ceremonyDateLabel}`, 960, 140);

    if ("nomIdx" in current) {
      const nom = finalistsByNom[current.nomIdx];
      if (nom) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "84px Georgia, serif";
        ctx.fillText(nom.title.toUpperCase(), 960, 420);

        if (current.type === "WINNER" && nom.winner) {
          ctx.fillStyle = "#ff6a13";
          ctx.font = "110px Georgia, serif";
          ctx.fillText(nom.winner.name.toUpperCase(), 960, 620);
          if (showPercentages) {
            ctx.fillStyle = "#e6e6e6";
            ctx.font = "48px Arial, sans-serif";
            ctx.fillText(`${nom.winner.percent}% ГОЛОСОВ`, 960, 720);
          }
        }
      }
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.font = "140px Georgia, serif";
      ctx.fillText("SALAM", 960, 560);
    }

    const link = document.createElement("a");
    link.download = `salam-slide-${stepIdx + 1}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  if (blackout) {
    return (
      <div
        onClick={() => setBlackout(false)}
        className="fixed inset-0 z-50 bg-black cursor-none"
      />
    );
  }

  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-black text-white select-none">
      {/* Ambient crystal sparks */}
      <HeroEmbersCanvas density={current.type === "WINNER" ? 110 : 45} className="z-0" />

      {/* Winner reveal flash overlay */}
      {current.type === "WINNER" && (
        <div
          key={flashKey}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 animate-vote-flash"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(255, 196, 120, 0.32), rgba(255, 106, 19, 0.08) 45%, transparent 72%)",
          }}
        />
      )}

      {/* Stage Content (16:9 fullscreen) */}
      <div className="relative z-10 flex h-full w-full max-w-[120rem] flex-col items-center justify-center px-[3rem] text-center">
        {current.type === "INTRO" && (
          <div className="flex flex-col items-center gap-[2rem]">
            <SalamLogo variant="hero" />
            <p className="font-display text-[2rem] md:text-[3rem] tracking-[0.22em] uppercase text-[#fff0e5]">
              ЦЕРЕМОНИЯ НАГРАЖДЕНИЯ · {ceremonyDateLabel}
            </p>
            <p className="text-[1.1rem] tracking-[0.14em] uppercase text-[#8a8a8a]">
              Нажмите → или Пробел для старта · F — Фуллскрин · B — Чёрный экран
            </p>
          </div>
        )}

        {current.type === "NOM_SPLASH" && activeNom && (
          <div className="flex flex-col items-center gap-[1.5rem]">
            {activeNom.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeNom.coverImage}
                alt={activeNom.title}
                className="h-[14rem] md:h-[18rem] w-auto object-contain mix-blend-lighten"
              />
            ) : (
              <SalamLogo variant="modal" />
            )}
            <p className="font-display text-[1.4rem] md:text-[1.8rem] tracking-[0.22em] uppercase text-[#ff8a3d]">
              НОМИНАЦИЯ {current.nomIdx + 1} ИЗ {finalistsByNom.length}
            </p>
            <h1 className="heading-gradient text-[3.5rem] md:text-[7rem] leading-[1.02] tracking-[0.08em]">
              {activeNom.title}
            </h1>
          </div>
        )}

        {/* FULLSCREEN SPOTLIGHT: each of the Top-4 finalists enters huge one-by-one */}
        {current.type === "NOMINEE_SPOTLIGHT" && activeNom && spotlightFinalist && (
          <div
            key={`${activeNom.id}-${spotlightFinalist.id}`}
            className="flex h-full w-full flex-col items-center justify-center gap-[1.5rem] py-[3rem] animate-digit-roll"
          >
            <div className="flex flex-col items-center gap-[0.35rem]">
              <p className="font-display text-[1.15rem] md:text-[1.45rem] tracking-[0.22em] uppercase text-[#ff8a3d]">
                {activeNom.title} · ФИНАЛИСТ {current.finalistIdx + 1} ИЗ {activeNom.top4.length}
              </p>
            </div>

            {spotlightFinalist.videoUrl ? (
              <div className="relative flex max-h-[62vh] w-full max-w-[78vw] items-center justify-center border border-[#ff6a13]/55 bg-black shadow-[0_0_4rem_rgba(255,106,19,0.28)]">
                <video
                  ref={videoRef}
                  key={spotlightFinalist.videoUrl}
                  src={spotlightFinalist.videoUrl}
                  poster={spotlightFinalist.image || undefined}
                  autoPlay
                  controls
                  playsInline
                  onEnded={() => setVideoFinished(true)}
                  onError={() => setVideoFinished(true)}
                  className="max-h-[62vh] w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="scale-110 md:scale-125 my-[1.5rem]">
                  <NomineePortrait
                    src={spotlightFinalist.image || null}
                    alt={spotlightFinalist.name}
                    size="featured"
                    isVoted
                  />
                </div>
                {spotlightFinalist.audioUrl && (
                  <div className="mt-[1.25rem] w-[24rem] md:w-[36rem] border border-[#ff6a13]/55 bg-[#140c08] p-[0.7rem]">
                    <audio
                      key={spotlightFinalist.audioUrl}
                      src={spotlightFinalist.audioUrl}
                      autoPlay
                      controls
                      className="h-[2.6rem] w-full"
                    />
                  </div>
                )}
              </div>
            )}

            <h2 className="heading-gradient text-[2.5rem] md:text-[5rem] leading-[1.05] tracking-[0.08em]">
              {spotlightFinalist.name}
            </h2>

            {spotlightFinalist.videoUrl && !videoFinished && (
              <p className="text-[0.95rem] md:text-[1.1rem] tracking-[0.16em] uppercase text-[#ff8a3d]">
                Видео проигрывается — переход откроется после окончания
              </p>
            )}
            {spotlightFinalist.videoUrl && videoFinished && (
              <p className="text-[0.95rem] md:text-[1.1rem] tracking-[0.16em] uppercase text-[#8a8a8a]">
                Видео завершено — нажмите → для следующего финалиста
              </p>
            )}
          </div>
        )}

        {/* DRUMROLL: All 4 finalists together before winner reveal */}
        {current.type === "DRUMROLL" && activeNom && (
          <div className="flex w-full flex-col items-center gap-[2.5rem]">
            <p className="font-display text-[1.5rem] md:text-[2.2rem] tracking-[0.26em] uppercase text-[#ff8a3d] animate-pulse">
              И ПОБЕДИТЕЛЕМ СТАНОВИТСЯ...
            </p>
            <h2 className="heading-gradient text-[2.5rem] md:text-[4.2rem] tracking-[0.08em]">
              {activeNom.title}
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-[2.5rem] opacity-85">
              {activeNom.top4.map((m) => (
                <div key={m.id} className="flex flex-col items-center">
                  <NomineePortrait src={m.image || null} alt={m.name} size="modal" />
                  <p className="mt-[0.7rem] font-display text-[1.3rem] uppercase text-[#e6e6e6]">
                    {m.name}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {current.type === "WINNER" && activeNom && winner && (
          <div className="flex flex-col items-center gap-[1.5rem]">
            <p className="font-display text-[1.35rem] md:text-[1.8rem] tracking-[0.22em] uppercase text-[#ff8a3d]">
              ПОБЕДИТЕЛЬ В НОМИНАЦИИ «{activeNom.title}»
            </p>
            <div className="scale-110 transition-transform duration-700">
              <NomineePortrait
                src={winner.image || null}
                alt={winner.name}
                size="featured"
                isVoted
              />
            </div>
            <h1
              className="heading-gradient mt-[0.75rem] text-[3.5rem] md:text-[6.5rem] leading-none tracking-[0.08em]"
              style={{ filter: "drop-shadow(0 0 2.5rem rgba(255, 106, 19, 0.55))" }}
            >
              {winner.name}
            </h1>
            {showPercentages && (
              <p className="font-display text-[1.6rem] md:text-[2.4rem] tracking-[0.14em] text-[#fff0e5]">
                {winner.percent}% ГОЛОСОВ
              </p>
            )}
          </div>
        )}

        {current.type === "FINAL" && (
          <div className="flex flex-col items-center gap-[2rem]">
            <SalamLogo variant="hero" />
            <h1 className="heading-gradient text-[2.5rem] md:text-[4.5rem] tracking-[0.1em]">
              СПАСИБО ЗА УЧАСТИЕ В SALAM
            </h1>
          </div>
        )}
      </div>

      {/* Subtle presenter HUD bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex flex-wrap items-center justify-between gap-[1rem] bg-black/75 px-[1.5rem] py-[0.65rem] text-[0.85rem] text-[#8a8a8a] opacity-30 transition-opacity hover:opacity-100">
        <div className="flex items-center gap-[1rem]">
          <Link href="/admin" className="uppercase text-[#ff8a3d] hover:underline">
            ← Админка
          </Link>
          <span>
            Шаг {stepIdx + 1} / {steps.length}
          </span>
          <span>
            Офлайн-кэш: <strong className="text-white">{preloadPct}%</strong>
          </span>
        </div>

        <div className="flex items-center gap-[0.85rem]">
          {!videoFinished && (
            <button
              type="button"
              onClick={() => {
                setVideoFinished(true);
                goNext(true);
              }}
              className="border border-[#ff8a3d]/70 px-[0.65rem] py-[0.25rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer"
            >
              Пропустить видео ⏭
            </button>
          )}
          <label className="flex items-center gap-[0.4rem] cursor-pointer">
            <input
              type="checkbox"
              checked={showPercentages}
              onChange={(e) => setShowPercentages(e.target.checked)}
              className="accent-[#ff6a13]"
            />
            <span>% голосов</span>
          </label>
          <button
            type="button"
            onClick={exportSlidePng}
            className="border border-[#ff6a13]/45 px-[0.65rem] py-[0.25rem] uppercase text-white hover:bg-[#ff6a13] hover:text-black cursor-pointer"
          >
            PNG
          </button>
          <button
            type="button"
            onClick={goPrev}
            className="border border-white/20 px-[0.65rem] py-[0.25rem] text-white cursor-pointer"
          >
            ←
          </button>
          <button
            type="button"
            disabled={!videoFinished}
            onClick={() => goNext(false)}
            className="border border-[#ff6a13] bg-[#ff6a13] px-[0.75rem] py-[0.25rem] text-black font-medium disabled:opacity-40 cursor-pointer"
          >
            →
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="border border-white/20 px-[0.65rem] py-[0.25rem] uppercase text-white cursor-pointer"
          >
            F
          </button>
          <button
            type="button"
            onClick={() => setBlackout(true)}
            className="border border-white/20 px-[0.65rem] py-[0.25rem] uppercase text-white cursor-pointer"
          >
            B
          </button>
        </div>
      </div>
    </div>
  );
}
