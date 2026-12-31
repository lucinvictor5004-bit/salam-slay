import React from "react";
import Link from "next/link";
import { Header } from "@/components/sections/Header";
import { Footer } from "@/components/sections/Footer";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <Header />

      <main className="mx-auto max-w-[72rem] px-[1.25rem] pt-[8rem] md:pt-[10rem] pb-[6rem]">
        <Link
          href="/"
          className="font-display text-[1rem] md:text-[1.2rem] tracking-[0.14em] uppercase text-[#8a8a8a] hover:text-[#ff6a13]"
        >
          ← На главную
        </Link>

        <h1 className="heading-gradient mt-[1.5rem] text-[2rem] md:text-[3.5rem] leading-[1.08] tracking-[0.08em]">
          ПРАВИЛА И ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ
        </h1>

        <section className="salam-modal-panel mt-[2.5rem] p-[1.75rem] md:p-[3rem] space-y-[1.5rem] text-[0.95rem] md:text-[1.3rem] leading-[1.55] text-[#8a8a8a]">
          <h2 id="rules" className="font-display text-[1.35rem] md:text-[2rem] uppercase text-white">
            Правила голосования SALAM
          </h2>
          <p>
            TODO: текст — официальные правила проведения премии SALAM, сроки приёма голосов и
            порядок определения победителей.
          </p>

          <h2 className="font-display pt-[1rem] text-[1.35rem] md:text-[2rem] uppercase text-white">
            Обработка данных
          </h2>
          <p>
            TODO: текст — политика обработки данных авторизации (Telegram / VK ID) и хеширования
            технических идентификаторов для защиты от накрутки.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
