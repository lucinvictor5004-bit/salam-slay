"use client";

import React, { useEffect, useState } from "react";
import type { AboutSlide, FaqItem } from "@/data/mock-award";
import type { StoredNomination, StoredSettings } from "@/lib/store";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import { Header } from "@/components/sections/Header";
import { Hero } from "@/components/sections/Hero";
import { AboutSlider } from "@/components/sections/AboutSlider";
import { CountdownBanner } from "@/components/sections/CountdownBanner";
import { NominationsShowcase } from "@/components/sections/NominationsShowcase";
import { FaqSection } from "@/components/sections/FaqSection";
import { Footer } from "@/components/sections/Footer";
import { NominationModal } from "@/components/voting/NominationModal";
import {
  AuthModal,
  type AuthProvidersConfig,
  type AuthVoter,
} from "@/components/voting/AuthModal";

interface HomeClientProps {
  settings: StoredSettings;
  nominations: StoredNomination[];
  aboutSlides: AboutSlide[];
  faqItems: FaqItem[];
}

export function HomeClient({
  settings,
  nominations,
  aboutSlides,
  faqItems,
}: HomeClientProps) {
  const [activeNomination, setActiveNomination] = useState<StoredNomination | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [voter, setVoter] = useState<AuthVoter | null>(null);
  const [providers, setProviders] = useState<AuthProvidersConfig | undefined>(undefined);
  const [votesByNomination, setVotesByNomination] = useState<Record<string, string>>({});
  const [pendingVote, setPendingVote] = useState<{
    nominationId: string;
    nomineeId: string;
  } | null>(null);
  const [voteNotice, setVoteNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then(
        (data: {
          voter?: AuthVoter | null;
          votes?: Record<string, string>;
          providers?: AuthProvidersConfig;
        }) => {
          if (!active) return;
          setVoter(data.voter ?? null);
          setVotesByNomination(data.votes ?? {});
          if (data.providers) setProviders(data.providers);
        }
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const submitVote = async (nominationId: string, nomineeId: string) => {
    setVoteNotice(null);
    const res = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nominationId, nomineeId }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) {
      if (res.status === 401) {
        setPendingVote({ nominationId, nomineeId });
        setAuthOpen(true);
        return;
      }
      setVoteNotice(data.error || "Не удалось принять голос");
      return;
    }

    setVotesByNomination((prev) => ({ ...prev, [nominationId]: nomineeId }));
    setVoteNotice("Голос принят!");
    window.setTimeout(() => setVoteNotice(null), 2600);
  };

  const handleVote = (nominationId: string, nomineeId: string) => {
    if (!voter) {
      setPendingVote({ nominationId, nomineeId });
      setAuthOpen(true);
      return;
    }
    void submitVote(nominationId, nomineeId);
  };

  const handleAuthenticated = (
    authedVoter: AuthVoter,
    existingVotes: Record<string, string>
  ) => {
    setVoter(authedVoter);
    setVotesByNomination(existingVotes);
    if (pendingVote && !existingVotes[pendingVote.nominationId]) {
      const target = pendingVote;
      setPendingVote(null);
      void submitVote(target.nominationId, target.nomineeId);
    } else {
      setPendingVote(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setVoter(null);
    setVotesByNomination({});
  };

  const handleNextNomination = () => {
    if (!activeNomination || nominations.length === 0) return;
    const idx = nominations.findIndex((n) => n.id === activeNomination.id);
    const next = nominations[(idx + 1) % nominations.length];
    if (next) setActiveNomination(next);
  };

  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-black text-white">
        <Header
          votedCount={Object.keys(votesByNomination).length}
          totalNominations={nominations.length}
          voterName={voter?.displayName ?? null}
          onOpenAuth={() => setAuthOpen(true)}
          onLogout={() => void handleLogout()}
        />

        <main>
          <Hero
            votingOpen={settings.votingOpen}
            dateLabel={settings.ceremonyDateLabel}
            heroMediaUrl={settings.heroMediaUrl}
            heroMediaType={settings.heroMediaType}
          />
          <AboutSlider slides={aboutSlides} />
          <CountdownBanner
            votingOpen={settings.votingOpen}
            votingEndsAt={settings.votingEndsAt}
          />
          <NominationsShowcase
            nominations={nominations}
            votingOpen={settings.votingOpen}
            votesByNomination={votesByNomination}
            onOpenNomination={(nom) => setActiveNomination(nom)}
          />
          <FaqSection items={faqItems} />
        </main>

        <Footer footerImageUrl={settings.footerImageUrl} />

        {voteNotice && (
          <div className="fixed bottom-[2rem] left-1/2 z-[60] -translate-x-1/2 border border-[#ff8a3d] bg-[#140c08]/95 px-[2rem] py-[0.9rem] font-display text-[1rem] md:text-[1.25rem] tracking-[0.12em] uppercase text-[#ff8a3d] shadow-[0_0_2rem_rgba(255,106,19,0.35)]">
            {voteNotice}
          </div>
        )}

        <NominationModal
          nomination={activeNomination}
          votingOpen={settings.votingOpen}
          votedNomineeId={
            activeNomination ? (votesByNomination[activeNomination.id] ?? null) : null
          }
          onClose={() => setActiveNomination(null)}
          onNextNomination={handleNextNomination}
          onVote={handleVote}
        />

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          providers={providers}
          onAuthenticated={handleAuthenticated}
        />
      </div>
    </SmoothScrollProvider>
  );
}
