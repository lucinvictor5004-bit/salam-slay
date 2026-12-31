import React from "react";
import Link from "next/link";
import { SalamLogo } from "@/components/brand/SalamLogo";
import { TelegramIcon, VkIcon } from "@/components/ui/CrystalIcons";

interface FooterProps {
  footerImageUrl?: string | null;
}

export function Footer({ footerImageUrl = null }: FooterProps) {
  return (
    <footer
      id="footer"
      className="relative w-full overflow-hidden bg-black pt-[10rem] md:pt-[22rem] pb-[3rem] md:pb-[4rem]"
    >
      {/* Top-lit obsidian canyon ridge backdrop matching SLAY footer */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[36rem] md:h-[62rem] z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={footerImageUrl || "/brand/footer-cave.jpg"}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-top opacity-90"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #000000 0%, rgba(0,0,0,0.08) 18%, rgba(0,0,0,0.35) 55%, #000000 94%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto flex max-w-[94rem] flex-col items-center px-[1.25rem] text-center">
        <SalamLogo variant="footer" />

        <h2 className="heading-gradient mt-[1.2rem] md:mt-[1.5rem] max-w-[54rem] text-[1.7rem] md:text-[3.6rem] leading-[1.05] tracking-[0.06em]">
          ПОДПИСЫВАЙСЯ И СЛЕДИ
          <br />
          ЗА НОВОСТЯМИ
        </h2>

        <div className="mt-[2.5rem] md:mt-[3.5rem] flex items-center justify-center gap-[2.5rem] md:gap-[4rem] text-[#72320f]">
          <a
            href="https://t.me/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram SALAM"
            className="transition-colors duration-200 hover:text-[#ff6a13]"
          >
            <TelegramIcon className="h-[2.875rem] w-[2.875rem] md:h-[5.25rem] md:w-[5.25rem]" />
          </a>
          <a
            href="https://vk.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="VK SALAM"
            className="transition-colors duration-200 hover:text-[#ff6a13]"
          >
            <VkIcon className="h-[2.875rem] w-[2.875rem] md:h-[5.25rem] md:w-[5.25rem]" />
          </a>
        </div>

        <nav
          aria-label="Навигация в подвале"
          className="mt-[3rem] md:mt-[4.5rem] flex flex-wrap items-center justify-center gap-[1.5rem] md:gap-[3.5rem]"
        >
          <Link
            href="/#about"
            className="font-display text-[0.9375rem] md:text-[1.5rem] uppercase tracking-[0.06em] text-[#72320f] transition-colors hover:text-[#ff6a13]"
          >
            О премии
          </Link>
          <Link
            href="/#nominations"
            className="font-display text-[0.9375rem] md:text-[1.5rem] uppercase tracking-[0.06em] text-[#72320f] transition-colors hover:text-[#ff6a13]"
          >
            Номинации
          </Link>
          <Link
            href="/#faq"
            className="font-display text-[0.9375rem] md:text-[1.5rem] uppercase tracking-[0.06em] text-[#72320f] transition-colors hover:text-[#ff6a13]"
          >
            Вопрос-ответ
          </Link>
        </nav>

        <div className="radial-border-top mt-[3rem] md:mt-[4rem] flex w-full flex-col md:flex-row items-center justify-between gap-[1rem] pt-[2rem] text-[0.8125rem] md:text-[1.125rem] text-[#72320f]">
          <div className="flex flex-wrap items-center justify-center gap-[1.5rem] md:gap-[2.5rem]">
            <Link href="/privacy" className="transition-colors hover:text-[#ff6a13]">
              Политика конфиденциальности
            </Link>
            <Link href="/privacy#rules" className="transition-colors hover:text-[#ff6a13]">
              Правила SALAM
            </Link>
          </div>
          <span>2026 © SALAM</span>
        </div>
      </div>
    </footer>
  );
}
