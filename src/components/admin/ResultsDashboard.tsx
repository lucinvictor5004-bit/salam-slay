"use client";

import React, { useState } from "react";
import type { AdminResultsData } from "@/lib/store";

export function ResultsDashboard({ initialData }: { initialData: AdminResultsData }) {
  const [data, setData] = useState(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [top4Only, setTop4Only] = useState(true);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/results");
      if (res.ok) {
        setData((await res.json()) as AdminResultsData);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const maxTimeline = Math.max(1, ...data.timeline.map((t) => t.count));

  return (
    <div className="space-y-[2.5rem]">
      <div className="flex flex-wrap items-center justify-between gap-[1rem]">
        <div>
          <h1 className="heading-gradient text-[2rem] md:text-[3rem] tracking-[0.08em]">
            РЕЗУЛЬТАТЫ ГОЛОСОВАНИЯ
          </h1>
          <p className="mt-[0.35rem] text-[0.95rem] md:text-[1.15rem] text-[#8a8a8a]">
            Закрытая аналитика. Публично эти данные недоступны нигде.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-[1rem]">
          <div className="inline-grid grid-cols-2 border border-[#ff6a13]/45 bg-[#0c0806]">
            <button
              type="button"
              onClick={() => setTop4Only(true)}
              className={`px-[1rem] py-[0.65rem] text-[0.9rem] uppercase tracking-[0.08em] cursor-pointer ${
                top4Only ? "bg-[#ff6a13] text-black font-medium" : "text-[#8a8a8a] hover:text-white"
              }`}
            >
              ТОП-4 итогов
            </button>
            <button
              type="button"
              onClick={() => setTop4Only(false)}
              className={`px-[1rem] py-[0.65rem] text-[0.9rem] uppercase tracking-[0.08em] cursor-pointer ${
                !top4Only ? "bg-[#ff6a13] text-black font-medium" : "text-[#8a8a8a] hover:text-white"
              }`}
            >
              Все
            </button>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="border border-[#ff6a13]/55 bg-[#140c08] px-[1.4rem] py-[0.7rem] text-[0.95rem] md:text-[1.1rem] uppercase tracking-[0.08em] text-white hover:border-[#ff6a13] cursor-pointer"
          >
            {refreshing ? "Обновление..." : "Обновить"}
          </button>

          <a
            href={top4Only ? "/api/admin/results/export?top=4" : "/api/admin/results/export"}
            className="bg-[#ff6a13] px-[1.4rem] py-[0.7rem] text-[0.95rem] md:text-[1.1rem] uppercase tracking-[0.08em] text-black font-medium hover:bg-[#ff8a3d]"
          >
            Экспорт CSV {top4Only ? "(ТОП-4)" : "(Все)"}
          </a>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-[1.5rem]">
        <div className="salam-modal-panel p-[1.75rem]">
          <p className="text-[0.85rem] md:text-[1rem] uppercase tracking-[0.12em] text-[#8a8a8a]">
            Всего голосующих
          </p>
          <p className="countdown-gradient mt-[0.5rem] text-[2.5rem] md:text-[3.5rem] leading-none">
            {data.totalVoters}
          </p>
        </div>
        <div className="salam-modal-panel p-[1.75rem]">
          <p className="text-[0.85rem] md:text-[1rem] uppercase tracking-[0.12em] text-[#8a8a8a]">
            Всего голосов
          </p>
          <p className="countdown-gradient mt-[0.5rem] text-[2.5rem] md:text-[3.5rem] leading-none">
            {data.totalVotes}
          </p>
        </div>
        <div className="salam-modal-panel p-[1.75rem]">
          <p className="text-[0.85rem] md:text-[1rem] uppercase tracking-[0.12em] text-[#8a8a8a]">
            Номинаций
          </p>
          <p className="countdown-gradient mt-[0.5rem] text-[2.5rem] md:text-[3.5rem] leading-none">
            {data.nominations.length}
          </p>
        </div>
      </div>

      {/* Timeline chart */}
      <section className="salam-modal-panel p-[1.75rem]">
        <h2 className="font-display text-[1.4rem] md:text-[1.8rem] uppercase tracking-[0.08em] text-white mb-[1.25rem]">
          Динамика голосов по часам
        </h2>
        {data.timeline.length === 0 ? (
          <p className="text-[0.95rem] md:text-[1.1rem] text-[#8a8a8a]">
            Голосов пока нет — график появится после первых голосов.
          </p>
        ) : (
          <div className="flex items-end gap-[0.65rem] h-[12rem] overflow-x-auto pb-[0.5rem]">
            {data.timeline.map((point) => (
              <div
                key={point.bucket}
                className="flex min-w-[3.5rem] flex-col items-center justify-end h-full gap-[0.4rem]"
              >
                <span className="text-[0.8rem] text-[#ff8a3d]">{point.count}</span>
                <div
                  className="w-full max-w-[2.5rem] bg-gradient-to-t from-[#c94a00] to-[#ff8a3d]"
                  style={{ height: `${Math.max(8, Math.round((point.count / maxTimeline) * 100))}%` }}
                />
                <span className="text-[0.7rem] text-[#585858] whitespace-nowrap">
                  {point.bucket.slice(5)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Breakdown per nomination */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[1.75rem]">
        {data.nominations.map((nom) => (
          <section key={nom.id} className="salam-modal-panel p-[1.75rem]">
            <div className="flex items-center justify-between gap-[1rem] mb-[1.25rem]">
              <h3 className="heading-gradient text-[1.4rem] md:text-[1.85rem] tracking-[0.06em]">
                {nom.title}
              </h3>
              <span className="text-[0.9rem] md:text-[1.05rem] text-[#8a8a8a]">
                {nom.totalVotes} голосов
              </span>
            </div>

            <div className="space-y-[0.9rem]">
              {(top4Only ? nom.nominees.slice(0, 4) : nom.nominees).map((m, idx) => (
                <div key={m.id} className="space-y-[0.35rem]">
                  <div className="flex items-center justify-between text-[0.95rem] md:text-[1.1rem]">
                    <span className={idx === 0 && m.votes > 0 ? "text-[#ff8a3d] font-medium" : "text-white"}>
                      {idx + 1}. {m.name}
                    </span>
                    <span className="tabular-nums text-[#8a8a8a]">
                      {m.votes} ({m.percent}%)
                    </span>
                  </div>
                  <div className="h-[0.4rem] w-full bg-[#141419] overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${m.percent}%`,
                        background:
                          idx === 0
                            ? "linear-gradient(90deg, #ff6a13, #ffb35c)"
                            : "linear-gradient(90deg, #72320f, #c94a00)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
