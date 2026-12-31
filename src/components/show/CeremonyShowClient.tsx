"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { AdminResultsData } from "@/lib/store";
import { SalamLogo } from "@/components/brand/SalamLogo";
import { NomineePortrait } from "@/components/ui/NomineePortrait";
import { HeroEmbersCanvas } from "@/components/motion/HeroEmbersCanvas";
import {
  WinnerRunwayStage,
  type RunwayPhase,
} from "@/components/show/WinnerRunwayStage";
import { CeremonyAudioEngine } from "@/lib/ceremony-audio";

type ShowNomination = AdminResultsData["nominations"][number];

type SlideStep =
  | { type: "INTRO" }
  | { type: "NOM_SPLASH"; nomIdx: number }
  | { type: "NOMINEE_SPOTLIGHT"; nomIdx: number; finalistIdx: number }
  | { type: "RUNWAY"; nomIdx: number; phase: RunwayPhase }
  | { type: "FINAL" };

interface CeremonyShowClientProps {
  nominations: ShowNomination[];
  showPercentagesDefault: boolean;
  ceremonyDateLabel: string;
}

const RUNWAY_PHASES: RunwayPhase[] = [
  "STAGE_DIM",
  "STAGE_DRUMROLL",
  "STAGE_REVEAL",
  "STAGE_WALK",
  "STAGE_PEDESTAL",
];

export function CeremonyShowClient({
  nominations,
  showPercentagesDefault,
  ceremonyDateLabel,
}: CeremonyShowClientProps) {
  const [showPercentages, setShowPercentages] = useState(showPercentagesDefault);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [blackout, setBlackout] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [preloadPct, setPreloadPct] = useState(0);
  const [videoFinished, setVideoFinished] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<CeremonyAudioEngine | null>(null);

  useEffect(() => {
    const engine = new CeremonyAudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Top-4 finalists per nomination (alphabetical order during spotlights so winner stays secret)
  const finalistsByNom = useMemo(() => {
    return nominations.map((nom) => {
      const top4 = nom.nominees.slice(0, 4);
      const winner = top4[0] ?? null;
      const displayOrder = [...top4].sort((a, b) => a.name.localeCompare(b.name, "ru"));
      return {
        ...nom,
        top4: displayOrder,
        allNominees: nom.nominees,
        winner,
      };
    });
  }, [nominations]);

  // Full ceremony sequence:
  // INTRO -> [NOM_SPLASH -> SPOTLIGHT 1..4 -> RUNWAY (DIM -> DRUMROLL -> REVEAL -> WALK -> PEDESTAL)] -> FINAL
  const steps = useMemo<SlideStep[]>(() => {
    const seq: SlideStep[] = [{ type: "INTRO" }];
    finalistsByNom.forEach((nom, nomIdx) => {
      seq.push({ type: "NOM_SPLASH", nomIdx });
      nom.top4.forEach((_m, finalistIdx) => {
        seq.push({ type: "NOMINEE_SPOTLIGHT", nomIdx, finalistIdx });
      });
      if (nom.winner) {
        RUNWAY_PHASES.forEach((phase) => {
          seq.push({ type: "RUNWAY", nomIdx, phase });
        });
      }
    });
    seq.push({ type: "FINAL" });
    return seq;
  }, [finalistsByNom]);

  const current = useMemo<SlideStep>(
    () => steps[stepIdx] ?? { type: "INTRO" },
    [steps, stepIdx]
  );
  const activeNom =
    "nomIdx" in current ? (finalistsByNom[current.nomIdx] ?? null) : null;
  const spotlightFinalist =
    current.type === "NOMINEE_SPOTLIGHT" && activeNom
      ? (activeNom.top4[current.finalistIdx] ?? null)
      : null;

  // Trigger optional Web Audio effects cleanly per runway phase
  useEffect(() => {
    const engine = audioRef.current;
    if (!engine) return;

    if (current.type !== "RUNWAY") {
      engine.stopAll();
      return;
    }

    if (current.phase === "STAGE_DRUMROLL") {
      engine.stopApplause();
      engine.startDrumroll();
    } else if (current.phase === "STAGE_REVEAL") {
      engine.playRevealImpact();
    } else if (current.phase === "STAGE_WALK") {
      engine.stopDrumroll();
      engine.startApplause();
    } else if (current.phase === "STAGE_PEDESTAL") {
      engine.stopDrumroll();
    } else {
      engine.stopAll();
    }
  }, [current]);

  // Lock advancing during spotlight video until finished (interruptible via HUD skip if needed)
  useEffect(() => {
    if (current.type === "NOMINEE_SPOTLIGHT" && spotlightFinalist?.videoUrl) {
      setVideoFinished(false);
    } else {
      setVideoFinished(true);
    }
  }, [stepIdx, current.type, spotlightFinalist?.videoUrl]);

  // Preload all images, cutouts, and Pro WEBM videos for 100% offline 60fps ceremony playback
  useEffect(() => {
    const imgUrls = new Set<string>(["/brand/hero-crystal-exact.jpg", "/brand/footer-cave.jpg"]);
    const vidUrls = new Set<string>();

    for (const nom of finalistsByNom) {
      if (nom.coverImage) imgUrls.add(nom.coverImage);
      for (const m of nom.allNominees) {
        if (m.image) imgUrls.add(m.image);
        if (m.cutoutImage) imgUrls.add(m.cutoutImage);
        if (m.walkWebmUrl) vidUrls.add(m.walkWebmUrl);
        if (m.clapWebmUrl) vidUrls.add(m.clapWebmUrl);
      }
    }

    const total = imgUrls.size + vidUrls.size;
    if (total === 0) {
      setPreloadPct(100);
      return;
    }

    let loaded = 0;
    const markDone = () => {
      loaded += 1;
      setPreloadPct(Math.round((loaded / total) * 100));
    };

    imgUrls.forEach((url) => {
      const img = new window.Image();
      img.onload = markDone;
      img.onerror = markDone;
      img.src = url;
    });

    vidUrls.forEach((url) => {
      const v = document.createElement("video");
      v.preload = "auto";
      v.onloadeddata = markDone;
      v.onerror = markDone;
      v.src = url;
    });
  }, [finalistsByNom]);

  const goNext = useCallback(
    (force = false) => {
      if (!force && !videoFinished) return;
      setBlackout(false);
      setStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
    },
    [steps.length, videoFinished]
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

    if ("nomIdx" in current && activeNom) {
      ctx.fillStyle = "#ffffff";
      ctx.font = "84px Georgia, serif";
      ctx.fillText(activeNom.title.toUpperCase(), 960, 420);

      if (current.type === "RUNWAY" && activeNom.winner) {
        ctx.fillStyle = "#ff6a13";
        ctx.font = "110px Georgia, serif";
        ctx.fillText(activeNom.winner.name.toUpperCase(), 960, 620);
        if (showPercentages) {
          ctx.fillStyle = "#e6e6e6";
          ctx.font = "48px Arial, sans-serif";
          ctx.fillText(`${activeNom.winner.percent}% ГОЛОСОВ`, 960, 720);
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
      {/* 3D RUNWAY STAGE (kept mounted seamlessly across all 5 phases of a nomination!) */}
      {current.type === "RUNWAY" && activeNom && activeNom.winner ? (
        <WinnerRunwayStage
          key={`runway-${activeNom.id}`}
          nominationTitle={activeNom.title}
          nominees={activeNom.allNominees}
          winner={activeNom.winner}
          phase={current.phase}
          showPercentages={showPercentages}
          onWalkComplete={() => {
            if (current.phase === "STAGE_WALK") {
              goNext(true);
            }
          }}
        />
      ) : (
        <>
          <HeroEmbersCanvas density={48} className="z-0" />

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

            {current.type === "NOMINEE_SPOTLIGHT" && activeNom && spotlightFinalist && (
              <div
                key={`${activeNom.id}-${spotlightFinalist.id}`}
                className="flex h-full w-full flex-col items-center justify-center gap-[1.5rem] py-[3rem] animate-digit-roll"
              >
                <p className="font-display text-[1.15rem] md:text-[1.45rem] tracking-[0.22em] uppercase text-[#ff8a3d]">
                  {activeNom.title} · ФИНАЛИСТ {current.finalistIdx + 1} ИЗ {activeNom.top4.length}
                </p>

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
        </>
      )}

      {/* Subtle presenter HUD bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex flex-wrap items-center justify-between gap-[1rem] bg-black/80 px-[1.5rem] py-[0.65rem] text-[0.85rem] text-[#8a8a8a] opacity-30 transition-opacity hover:opacity-100">
        <div className="flex items-center gap-[1rem]">
          <Link href="/admin" className="uppercase text-[#ff8a3d] hover:underline">
            ← Админка
          </Link>
          <span>
            Шаг {stepIdx + 1} / {steps.length}
            {current.type === "RUNWAY" ? ` · ${current.phase.replace("STAGE_", "")}` : ""}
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
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="accent-[#ff6a13]"
            />
            <span>Звук</span>
          </label>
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
