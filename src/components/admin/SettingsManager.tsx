"use client";

import React, { useState } from "react";
import type { StoredSettings } from "@/lib/store";

function toLocalDatetimeInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SettingsManager({
  initialSettings,
}: {
  initialSettings: StoredSettings;
}) {
  const [votingOpen, setVotingOpen] = useState(initialSettings.votingOpen);
  const [votingEndsAt, setVotingEndsAt] = useState(
    toLocalDatetimeInput(initialSettings.votingEndsAt)
  );
  const [ceremonyDateLabel, setCeremonyDateLabel] = useState(
    initialSettings.ceremonyDateLabel
  );
  const [heroMediaUrl, setHeroMediaUrl] = useState(initialSettings.heroMediaUrl ?? "");
  const [heroMediaType, setHeroMediaType] = useState<"image" | "video">(
    initialSettings.heroMediaType
  );
  const [footerImageUrl, setFooterImageUrl] = useState(
    initialSettings.footerImageUrl ?? ""
  );
  const [showPercentages, setShowPercentages] = useState(
    initialSettings.showPercentagesInCeremony
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const uploadFile = async (
    file: File,
    target: "hero" | "footer"
  ) => {
    setUploading(target);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as {
        url?: string;
        mediaType?: "image" | "video";
        error?: string;
      };
      if (!res.ok || !data.url) {
        setMessage(data.error || "Ошибка загрузки файла");
        return;
      }
      if (target === "hero") {
        setHeroMediaUrl(data.url);
        setHeroMediaType(data.mediaType ?? "image");
      } else {
        setFooterImageUrl(data.url);
      }
      setMessage("Файл загружен. Нажмите «Сохранить настройки», чтобы применить на сайте.");
    } finally {
      setUploading(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          votingOpen,
          votingEndsAt: votingEndsAt ? new Date(votingEndsAt).toISOString() : null,
          ceremonyDateLabel: ceremonyDateLabel || "31.12.26",
          heroMediaUrl: heroMediaUrl.trim() || null,
          heroMediaType,
          footerImageUrl: footerImageUrl.trim() || null,
          showPercentagesInCeremony: showPercentages,
        }),
      });
      if (!res.ok) {
        setMessage("Не удалось сохранить настройки");
        return;
      }
      setMessage("Настройки сохранены и уже применены на сайте!");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-[68rem] space-y-[2rem]">
      <div>
        <h1 className="heading-gradient text-[2rem] md:text-[3rem] tracking-[0.08em]">
          НАСТРОЙКИ САЙТА И МЕДИА
        </h1>
        <p className="mt-[0.35rem] text-[0.95rem] md:text-[1.15rem] text-[#8a8a8a]">
          Управление голосованием, таймером, фоновым видео/картинкой Hero, футером и режимом церемонии.
        </p>
      </div>

      {/* Voting controls */}
      <section className="salam-modal-panel p-[2rem] space-y-[1.5rem]">
        <h2 className="font-display text-[1.45rem] md:text-[1.8rem] uppercase text-white">
          Голосование и таймер
        </h2>

        <label className="flex items-center gap-[0.9rem] text-[1rem] md:text-[1.2rem] cursor-pointer">
          <input
            type="checkbox"
            checked={votingOpen}
            onChange={(e) => setVotingOpen(e.target.checked)}
            className="h-[1.25rem] w-[1.25rem] accent-[#ff6a13]"
          />
          <span>
            Голосование открыто{" "}
            <span className="text-[#8a8a8a]">
              ({votingOpen ? "пользователи могут голосовать" : "приём голосов остановлен"})
            </span>
          </span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[1.5rem]">
          <div>
            <label className="block text-[0.85rem] md:text-[1rem] uppercase tracking-[0.1em] text-[#8a8a8a] mb-[0.45rem]">
              Дата и время окончания голосования
            </label>
            <input
              type="datetime-local"
              value={votingEndsAt}
              onChange={(e) => setVotingEndsAt(e.target.value)}
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/40 bg-[#140c08] px-[1rem] py-[0.8rem] text-[1rem] md:text-[1.1rem] text-white outline-none focus:border-[#ff6a13]"
            />
          </div>

          <div>
            <label className="block text-[0.85rem] md:text-[1rem] uppercase tracking-[0.1em] text-[#8a8a8a] mb-[0.45rem]">
              Дата в Hero (подпись)
            </label>
            <input
              type="text"
              value={ceremonyDateLabel}
              onChange={(e) => setCeremonyDateLabel(e.target.value)}
              placeholder="31.12.26"
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/40 bg-[#140c08] px-[1rem] py-[0.8rem] text-[1rem] md:text-[1.1rem] text-white outline-none focus:border-[#ff6a13]"
            />
          </div>
        </div>
      </section>

      {/* Hero & Footer Media (Images + Videos) */}
      <section className="salam-modal-panel p-[2rem] space-y-[1.75rem]">
        <h2 className="font-display text-[1.45rem] md:text-[1.8rem] uppercase text-white">
          Фон Hero (картинка или видео MP4/WEBM) и Футер
        </h2>

        <div className="space-y-[0.9rem]">
          <label className="block text-[0.85rem] md:text-[1rem] uppercase tracking-[0.1em] text-[#8a8a8a]">
            Hero фон (оставьте пустым для стандартного анимированного кристалла SALAM)
          </label>
          <div className="flex flex-wrap items-center gap-[1rem]">
            <input
              type="text"
              value={heroMediaUrl}
              onChange={(e) => setHeroMediaUrl(e.target.value)}
              placeholder="/uploads/... или https://..."
              className="flex-1 min-w-[16rem] rounded-[0.25rem] border border-[#ff6a13]/40 bg-[#140c08] px-[1rem] py-[0.75rem] text-[0.95rem] md:text-[1.1rem] text-white outline-none focus:border-[#ff6a13]"
            />
            <select
              value={heroMediaType}
              onChange={(e) => setHeroMediaType(e.target.value === "video" ? "video" : "image")}
              className="rounded-[0.25rem] border border-[#ff6a13]/40 bg-[#140c08] px-[1rem] py-[0.75rem] text-[0.95rem] md:text-[1.1rem] text-white"
            >
              <option value="image">Картинка</option>
              <option value="video">Видео (MP4/WEBM)</option>
            </select>
            <label className="border border-[#ff6a13]/65 bg-[#140c08] px-[1.2rem] py-[0.75rem] text-[0.9rem] md:text-[1rem] uppercase tracking-[0.08em] text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
              {uploading === "hero" ? "Загрузка..." : "Загрузить файл"}
              <input
                type="file"
                accept="image/*,video/mp4,video/webm"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadFile(f, "hero");
                }}
              />
            </label>
            {heroMediaUrl && (
              <button
                type="button"
                onClick={() => {
                  setHeroMediaUrl("");
                  setHeroMediaType("image");
                }}
                className="text-[0.9rem] uppercase text-[#8a8a8a] hover:text-[#ff6a13] cursor-pointer"
              >
                Сбросить
              </button>
            )}
          </div>
        </div>

        <div className="space-y-[0.9rem] pt-[0.5rem]">
          <label className="block text-[0.85rem] md:text-[1rem] uppercase tracking-[0.1em] text-[#8a8a8a]">
            Фон футера (картинка)
          </label>
          <div className="flex flex-wrap items-center gap-[1rem]">
            <input
              type="text"
              value={footerImageUrl}
              onChange={(e) => setFooterImageUrl(e.target.value)}
              placeholder="/uploads/... или https://..."
              className="flex-1 min-w-[16rem] rounded-[0.25rem] border border-[#ff6a13]/40 bg-[#140c08] px-[1rem] py-[0.75rem] text-[0.95rem] md:text-[1.1rem] text-white outline-none focus:border-[#ff6a13]"
            />
            <label className="border border-[#ff6a13]/65 bg-[#140c08] px-[1.2rem] py-[0.75rem] text-[0.9rem] md:text-[1rem] uppercase tracking-[0.08em] text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
              {uploading === "footer" ? "Загрузка..." : "Загрузить фото"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadFile(f, "footer");
                }}
              />
            </label>
          </div>
        </div>
      </section>

      {/* Ceremony settings */}
      <section className="salam-modal-panel p-[2rem] space-y-[1rem]">
        <h2 className="font-display text-[1.45rem] md:text-[1.8rem] uppercase text-white">
          Режим презентации (/admin/show)
        </h2>
        <label className="flex items-center gap-[0.9rem] text-[1rem] md:text-[1.2rem] cursor-pointer">
          <input
            type="checkbox"
            checked={showPercentages}
            onChange={(e) => setShowPercentages(e.target.checked)}
            className="h-[1.25rem] w-[1.25rem] accent-[#ff6a13]"
          />
          <span>Показывать процент голосов при объявлении победителя на экране церемонии</span>
        </label>
      </section>

      {message && (
        <p className="text-[1rem] md:text-[1.15rem] text-[#ff8a3d]">{message}</p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="bg-[#ff6a13] px-[2.25rem] py-[1rem] font-display text-[1.1rem] md:text-[1.3rem] uppercase tracking-[0.14em] text-black font-medium hover:bg-[#ff8a3d] disabled:opacity-50 cursor-pointer"
      >
        {saving ? "СОХРАНЕНИЕ..." : "СОХРАНИТЬ НАСТРОЙКИ"}
      </button>
    </form>
  );
}
