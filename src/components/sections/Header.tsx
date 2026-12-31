"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SalamLogo } from "@/components/brand/SalamLogo";
import { CrystalStarIcon, TelegramIcon, VkIcon } from "@/components/ui/CrystalIcons";

interface HeaderProps {
  votedCount?: number;
  totalNominations?: number;
  voterName?: string | null;
  onOpenAuth?: () => void;
  onLogout?: () => void;
}

const NAV_LINKS = [
  { href: "/#about", label: "О премии" },
  { href: "/#nominations", label: "Номинации" },
  { href: "/#faq", label: "Вопрос-ответ" },
];

export function Header({
  votedCount = 0,
  totalNominations = 0,
  voterName = null,
  onOpenAuth,
  onLogout,
}: HeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <header className="radial-border-bottom fixed inset-x-0 top-0 z-40 h-[4.625rem] md:h-[5rem] bg-black/95 backdrop-blur-xs px-[1.25rem] md:px-[3rem]">
        <div className="mx-auto grid h-full max-w-[116rem] grid-cols-[1fr_auto_1fr] items-center gap-[1.5rem]">
          {/* Left desktop navigation */}
          <nav aria-label="Основная навигация" className="hidden md:flex items-center gap-[2.25rem]">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="font-display text-[1.125rem] tracking-[0.04em] text-[#585858] transition-colors duration-200 hover:text-[#ff6a13]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Mobile left spacer */}
          <div className="md:hidden" />

          {/* Centered brand emblem */}
          <Link href="/" className="justify-self-center" aria-label="На главную SALAM">
            <SalamLogo variant="header" />
          </Link>

          {/* Right desktop controls */}
          <div className="hidden md:flex items-center justify-end gap-[1.75rem]">
            {totalNominations > 0 && voterName && (
              <span className="text-[1rem] tracking-[0.08em] uppercase text-[#8a8a8a]">
                Голосов:{" "}
                <span className="text-[#ff6a13] font-medium">
                  {votedCount} / {totalNominations}
                </span>
              </span>
            )}

            {voterName ? (
              <div className="flex items-center gap-[1rem]">
                <span className="text-[1.05rem] tracking-[0.06em] uppercase text-[#e6e6e6]">
                  {voterName}
                </span>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="text-[1rem] tracking-[0.09em] uppercase text-[#585858] transition-colors hover:text-[#ff6a13] cursor-pointer"
                  >
                    Выйти
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="text-[1.125rem] tracking-[0.09em] uppercase text-[#8a8a8a] transition-colors hover:text-[#ff6a13] cursor-pointer"
              >
                Войти
              </button>
            )}

            <div className="flex items-center gap-[0.9rem] text-[#585858]">
              <a
                href="#footer"
                aria-label="Telegram"
                className="transition-colors hover:text-[#ff6a13]"
              >
                <TelegramIcon className="h-[1.35rem] w-[1.35rem]" />
              </a>
              <a
                href="#footer"
                aria-label="VK"
                className="transition-colors hover:text-[#ff6a13]"
              >
                <VkIcon className="h-[1.45rem] w-[1.45rem]" />
              </a>
            </div>
          </div>

          {/* Mobile hamburger button matching SLAY's 3 tapering orange bars */}
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={drawerOpen ? "Закрыть меню" : "Открыть меню"}
            aria-expanded={drawerOpen}
            className="md:hidden justify-self-end flex flex-col items-center justify-center gap-[5px] p-2 cursor-pointer"
          >
            {drawerOpen ? (
              <CrystalStarIcon className="h-6 w-6 rotate-45" />
            ) : (
              <>
                <span className="block h-[2px] w-[26px] bg-[#ff6a13]" />
                <span className="block h-[2px] w-[18px] bg-[#ff6a13]" />
                <span className="block h-[2px] w-[10px] bg-[#ff6a13]" />
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile full-screen navigation drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between bg-black px-6 pt-28 pb-10 md:hidden">
          <nav className="flex flex-col items-center gap-7">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className="heading-gradient text-[1.75rem] tracking-[0.1em]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="radial-border-top pt-6 flex flex-col items-center gap-5">
            {voterName ? (
              <div className="flex flex-col items-center gap-2">
                <span className="text-sm uppercase tracking-[0.08em] text-white">
                  {voterName} ({votedCount}/{totalNominations})
                </span>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onLogout();
                    }}
                    className="text-xs uppercase tracking-[0.1em] text-[#ff6a13]"
                  >
                    Выйти
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenAuth?.();
                }}
                className="text-sm uppercase tracking-[0.12em] text-[#ff6a13] border border-[#ff6a13]/60 px-6 py-2.5"
              >
                Войти для голосования
              </button>
            )}

            <div className="flex items-center gap-6 text-[#72320f]">
              <a href="#footer" onClick={() => setDrawerOpen(false)} aria-label="Telegram">
                <TelegramIcon className="h-7 w-7" />
              </a>
              <a href="#footer" onClick={() => setDrawerOpen(false)} aria-label="VK">
                <VkIcon className="h-7 w-7" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
