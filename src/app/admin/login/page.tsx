"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { SalamLogo } from "@/components/brand/SalamLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Неверный логин или пароль");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Ошибка соединения");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-black px-[1.25rem] text-white">
      <div className="salam-auth-dialog w-full max-w-[36rem] px-[2rem] py-[3rem] md:px-[3.5rem] md:py-[3.5rem]">
        <div className="flex flex-col items-center text-center">
          <SalamLogo variant="modal" />
          <h1 className="heading-gradient mt-[1.5rem] text-[1.75rem] md:text-[2.4rem] tracking-[0.08em]">
            ВХОД В АДМИНКУ
          </h1>
          <p className="mt-[0.6rem] text-[0.9rem] md:text-[1.1rem] text-[#8a8a8a]">
            Управление номинациями, медиа, результатами и церемонией
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-[2rem] flex flex-col gap-[1.15rem]">
          <div>
            <label className="block text-[0.85rem] md:text-[1rem] uppercase tracking-[0.1em] text-[#8a8a8a] mb-[0.4rem]">
              Логин
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/40 bg-[#140c08] px-[1rem] py-[0.85rem] text-[1rem] md:text-[1.15rem] text-white outline-none focus:border-[#ff6a13]"
            />
          </div>

          <div>
            <label className="block text-[0.85rem] md:text-[1rem] uppercase tracking-[0.1em] text-[#8a8a8a] mb-[0.4rem]">
              Пароль
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Введите пароль администратора"
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/40 bg-[#140c08] px-[1rem] py-[0.85rem] text-[1rem] md:text-[1.15rem] text-white outline-none focus:border-[#ff6a13]"
            />
          </div>

          {error && (
            <p className="text-center text-[0.9rem] md:text-[1.05rem] text-[#ff8a3d]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-[0.5rem] w-full bg-[#ff6a13] py-[0.95rem] font-display text-[1.05rem] md:text-[1.25rem] tracking-[0.14em] uppercase text-black font-medium hover:bg-[#ff8a3d] disabled:opacity-50 cursor-pointer"
          >
            {loading ? "ВХОД..." : "ВОЙТИ"}
          </button>
        </form>
      </div>
    </div>
  );
}
