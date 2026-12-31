"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { StoredNomination, StoredSettings } from "@/lib/store";
import { Header } from "@/components/sections/Header";
import { Footer } from "@/components/sections/Footer";
import { GemButton } from "@/components/ui/GemButton";
import { NomineePortrait } from "@/components/ui/NomineePortrait";
import { CrystalCrownIcon } from "@/components/ui/CrystalIcons";
import {
  AuthModal,
  type AuthProvidersConfig,
  type AuthVoter,
} from "@/components/voting/AuthModal";

interface NominationPageClientProps {
  nomination: StoredNomination;
  nextNomination: { slug: string; title: string } | null;
  totalNominations: number;
  settings: StoredSettings;
}

export function NominationPageClient({
  nomination,
  nextNomination,
  totalNominations,
  settings,
}: NominationPageClientProps) {
  const [authOpen, setAuthOpen] = useState(false);
  const [voter, setVoter] = useState<AuthVoter | null>(null);
  const [providers, setProviders] = useState<AuthProvidersConfig | undefined>(undefined);
  const [votesMap, setVotesMap] = useState<Record<string, string>>({});
  const [pendingNomineeId, setPendingNomineeId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then(
        (data: {
          voter?: AuthVoter | null;
          votes?: Record<string, string>;
          providers?: AuthProvidersConfig;
        }) => {
          setVoter(data.voter ?? null);
          setVotesMap(data.votes ?? {});
          if (data.providers) setProviders(data.providers);
        }
      )
      .catch(() => undefined);
  }, []);

  const votedNomineeId = votesMap[nomination.id] ?? null;
  const canVote = settings.votingOpen && nomination.isActive && !votedNomineeId;

  const submitVote = async (nomineeId: string) => {
    setNotice(null);
    const res = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nominationId: nomination.id, nomineeId }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      if (res.status === 401) {
        setPendingNomineeId(nomineeId);
        setAuthOpen(true);
        return;
      }
      setNotice(data.error || "Не удалось принять голос");
      return;
    }
    setVotesMap((prev) => ({ ...prev, [nomination.id]: nomineeId }));
    setNotice("Голос принят!");
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleVote = (nomineeId: string) => {
    if (!voter) {
      setPendingNomineeId(nomineeId);
      setAuthOpen(true);
      return;
    }
    void submitVote(nomineeId);
  };

  const handleAuthenticated = (
    authedVoter: AuthVoter,
    existingVotes: Record<string, string>
  ) => {
    setVoter(authedVoter);
    setVotesMap(existingVotes);
    if (pendingNomineeId && !existingVotes[nomination.id]) {
      const id = pendingNomineeId;
      setPendingNomineeId(null);
      void submitVote(id);
    } else {
      setPendingNomineeId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setVoter(null);
    setVotesMap({});
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Header
        votedCount={Object.keys(votesMap).length}
        totalNominations={totalNominations}
        voterName={voter?.displayName ?? null}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={() => void handleLogout()}
      />

      <main className="mx-auto max-w-[104rem] px-[1.25rem] pt-[7.5rem] md:pt-[9rem] pb-[5rem]">
        <div className="mb-[2rem]">
          <Link
            href="/#nominations"
            className="font-display text-[1rem] md:text-[1.2rem] tracking-[0.14em] uppercase text-[#8a8a8a] transition-colors hover:text-[#ff6a13]"
          >
            ← Все номинации
          </Link>
        </div>

        <div className="salam-modal-panel flex flex-col md:flex-row items-center justify-between gap-[2rem] px-[1.75rem] py-[2rem] md:px-[3.5rem] md:py-[3rem] text-center md:text-left">
          <div>
            <p className="font-display text-[0.9rem] md:text-[1.15rem] tracking-[0.22em] uppercase text-[#ff6a13]">
              НОМИНАЦИЯ SALAM 2026
            </p>
            <h1 className="heading-gradient mt-[0.65rem] text-[2rem] md:text-[3.75rem] leading-[1.05] tracking-[0.08em]">
              {nomination.title}
            </h1>
            {nomination.description && (
              <p className="mt-[0.9rem] max-w-[54rem] text-[0.95rem] md:text-[1.4rem] leading-[1.45] text-[#8a8a8a]">
                {nomination.description}
              </p>
            )}
            <div className="mt-[1.75rem] flex flex-wrap items-center justify-center md:justify-start gap-[1.5rem]">
              {nextNomination && (
                <GemButton variant="compact" href={`/nominations/${nextNomination.slug}`}>
                  СЛЕДУЮЩАЯ НОМИНАЦИЯ
                </GemButton>
              )}
              {(!settings.votingOpen || !nomination.isActive) && (
                <span className="font-display text-[1rem] md:text-[1.25rem] tracking-[0.12em] uppercase text-[#8a8a8a]">
                  Голосование в этой номинации закрыто
                </span>
              )}
            </div>
          </div>

          {nomination.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={nomination.coverImage}
              alt={nomination.title}
              className="hidden md:block h-[9rem] w-[10rem] shrink-0 object-contain mix-blend-lighten"
            />
          ) : (
            <CrystalCrownIcon className="hidden md:block h-[7.5rem] w-[8.5rem] shrink-0" />
          )}
        </div>

        <div className="salam-modal-panel mt-[2rem] px-[1.5rem] py-[2.5rem] md:px-[3.5rem] md:py-[4rem]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-[2.5rem] gap-y-[3.5rem]">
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

                  <h2 className="mt-[1rem] font-display text-[1.25rem] md:text-[1.5rem] tracking-[0.08em] uppercase text-white">
                    {nominee.name}
                  </h2>

                  {nominee.description && (
                    <p className="mt-[0.35rem] text-[0.85rem] md:text-[1.1rem] text-[#8a8a8a]">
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
                      className="mt-[0.35rem] text-[0.85rem] md:text-[1.05rem] text-[#ff6a13] hover:text-[#ff8a3d]"
                    >
                      Ссылка на канал
                    </a>
                  )}

                  <div className="mt-[1.25rem] w-full max-w-[15rem]">
                    {isSelected ? (
                      <div className="flex flex-col items-center">
                        <span className="font-display text-[1rem] md:text-[1.2rem] tracking-[0.1em] uppercase text-[#ff8a3d]">
                          ВЫ ПРОГОЛОСОВАЛИ
                        </span>
                        <div className="status-underline mt-[0.5rem] w-full" />
                      </div>
                    ) : canVote ? (
                      <button
                        type="button"
                        onClick={() => handleVote(nominee.id)}
                        className="w-full border border-[#ff6a13]/65 bg-[#140c08] py-[0.7rem] font-display text-[0.95rem] md:text-[1.15rem] tracking-[0.12em] uppercase text-white transition-all duration-200 hover:border-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer"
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
      </main>

      <Footer footerImageUrl={settings.footerImageUrl} />

      {notice && (
        <div className="fixed bottom-[2rem] left-1/2 z-[60] -translate-x-1/2 border border-[#ff8a3d] bg-[#140c08]/95 px-[2rem] py-[0.9rem] font-display text-[1rem] md:text-[1.25rem] tracking-[0.12em] uppercase text-[#ff8a3d]">
          {notice}
        </div>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        providers={providers}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
