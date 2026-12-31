"use client";

import React, { useState } from "react";
import type { SuspiciousActivityData } from "@/lib/store";

export function SuspiciousManager({
  initialData,
}: {
  initialData: SuspiciousActivityData;
}) {
  const [data, setData] = useState(initialData);
  const [busy, setBusy] = useState<string | null>(null);

  const reload = async () => {
    const res = await fetch("/api/admin/suspicious");
    if (res.ok) setData((await res.json()) as SuspiciousActivityData);
  };

  const revokeByIp = async (ipHash: string) => {
    if (!window.confirm("Аннулировать ВСЕ голоса с этого IP-хеша?")) return;
    setBusy(ipHash);
    try {
      await fetch("/api/admin/suspicious", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ipHash }),
      });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  const revokeSingle = async (voteId: string) => {
    setBusy(voteId);
    try {
      await fetch("/api/admin/suspicious", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voteId }),
      });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-[2.5rem]">
      <div>
        <h1 className="heading-gradient text-[2rem] md:text-[3rem] tracking-[0.08em]">
          МОНИТОРИНГ ПОДОЗРИТЕЛЬНОЙ АКТИВНОСТИ
        </h1>
        <p className="mt-[0.35rem] text-[0.95rem] md:text-[1.15rem] text-[#8a8a8a]">
          Сырые IP не хранятся — отображаются только солёные SHA-256 хеши.
        </p>
      </div>

      <section className="salam-modal-panel p-[1.75rem] space-y-[1rem]">
        <h2 className="font-display text-[1.45rem] uppercase text-white">
          Кластеры с одного IP-хеша (2+ аккаунтов или 10+ голосов)
        </h2>
        {data.ipClusters.length === 0 ? (
          <p className="text-[#8a8a8a]">Подозрительных кластеров не обнаружено.</p>
        ) : (
          <div className="space-y-[0.75rem]">
            {data.ipClusters.map((cluster) => (
              <div
                key={cluster.ipHash}
                className="flex flex-wrap items-center justify-between gap-[1rem] border border-[#ff6a13]/35 bg-[#140c08] p-[1rem]"
              >
                <div>
                  <p className="font-mono text-[0.9rem] text-[#ff8a3d]">
                    {cluster.ipHash.slice(0, 20)}...
                  </p>
                  <p className="text-[0.9rem] text-[#8a8a8a]">
                    Аккаунтов: {cluster.uniqueVoters} · Голосов: {cluster.totalVotes} ·
                    Последний: {new Date(cluster.lastVoteAt).toLocaleString("ru-RU")}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy === cluster.ipHash}
                  onClick={() => void revokeByIp(cluster.ipHash)}
                  className="border border-red-500/60 px-[1rem] py-[0.5rem] text-[0.85rem] uppercase text-red-400 hover:bg-red-500/15 cursor-pointer"
                >
                  Аннулировать все
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="salam-modal-panel p-[1.75rem] space-y-[1rem]">
        <h2 className="font-display text-[1.45rem] uppercase text-white">
          Последние голоса ({data.recentVotes.length})
        </h2>
        {data.recentVotes.length === 0 ? (
          <p className="text-[#8a8a8a]">Голосов пока нет.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.95rem]">
              <thead className="border-b border-[#ff6a13]/30 text-[#8a8a8a] uppercase text-[0.85rem]">
                <tr>
                  <th className="py-[0.65rem] pr-[1rem]">Время</th>
                  <th className="py-[0.65rem] pr-[1rem]">Номинация</th>
                  <th className="py-[0.65rem] pr-[1rem]">Номинант</th>
                  <th className="py-[0.65rem] pr-[1rem]">IP Hash</th>
                  <th className="py-[0.65rem]">Действие</th>
                </tr>
              </thead>
              <tbody>
                {data.recentVotes.map((v) => (
                  <tr key={v.id} className="border-b border-white/5">
                    <td className="py-[0.65rem] pr-[1rem] text-[#8a8a8a]">
                      {new Date(v.createdAt).toLocaleString("ru-RU")}
                    </td>
                    <td className="py-[0.65rem] pr-[1rem] text-white">{v.nominationTitle}</td>
                    <td className="py-[0.65rem] pr-[1rem] text-[#ff8a3d]">{v.nomineeName}</td>
                    <td className="py-[0.65rem] pr-[1rem] font-mono text-[0.8rem] text-[#585858]">
                      {v.ipHash.slice(0, 14)}
                    </td>
                    <td className="py-[0.65rem]">
                      <button
                        type="button"
                        disabled={busy === v.id}
                        onClick={() => void revokeSingle(v.id)}
                        className="text-[0.85rem] uppercase text-red-400 hover:underline cursor-pointer"
                      >
                        Аннулировать
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
