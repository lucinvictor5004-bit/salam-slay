"use client";

import React, { useEffect, useState } from "react";
import { CrystalStarIcon, TelegramIcon, VkIcon } from "@/components/ui/CrystalIcons";
import { SalamLogo } from "@/components/brand/SalamLogo";

export interface AuthVoter {
  id: string;
  provider: "EMAIL" | "TELEGRAM" | "VK";
  displayName: string;
}

export interface AuthProvidersConfig {
  email: boolean;
  telegram: boolean;
  vk: boolean;
  telegramBotUsername: string | null;
  vkAppId: string | null;
}

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  providers?: AuthProvidersConfig;
  onAuthenticated: (voter: AuthVoter, votes: Record<string, string>) => void;
}

export function AuthModal({
  open,
  onClose,
  providers,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<"register" | "login">("register");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accepted) {
      setError("Подтвердите согласие с правилами голосования");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { displayName, email, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        error?: string;
        voter?: AuthVoter;
        votes?: Record<string, string>;
      };

      if (!res.ok || !data.voter) {
        setError(data.error || "Ошибка авторизации");
        return;
      }

      onAuthenticated(data.voter, data.votes ?? {});
      setPassword("");
      onClose();
    } catch {
      setError("Нет соединения с сервером");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-[1.25rem]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="salam-auth-dialog relative w-full max-w-[40rem] px-[1.75rem] py-[2.25rem] md:px-[3.25rem] md:py-[3rem] text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно входа"
          className="absolute top-[1.25rem] right-[1.25rem] p-1 transition-transform duration-200 hover:scale-110 cursor-pointer"
        >
          <CrystalStarIcon className="h-[1.6rem] w-[1.6rem] rotate-45" />
        </button>

        <div className="mb-[1.25rem] flex justify-center">
          <SalamLogo variant="modal" />
        </div>

        <p className="radial-border-bottom inline-block pb-[0.55rem] text-[0.8rem] md:text-[1rem] tracking-[0.2em] uppercase text-[#8a8a8a]">
          АВТОРИЗАЦИЯ ГОЛОСУЮЩЕГО
        </p>

        <h2
          id="auth-modal-title"
          className="heading-gradient mt-[1.25rem] text-[1.6rem] md:text-[2.25rem] leading-[1.1] tracking-[0.06em]"
        >
          {mode === "register" ? "РЕГИСТРАЦИЯ" : "ВХОД В АККАУНТ"}
        </h2>

        {/* Mode toggle tabs */}
        <div className="mt-[1.4rem] grid grid-cols-2 border border-[#ff6a13]/35 bg-[#0c0806]">
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`py-[0.75rem] font-display text-[0.95rem] md:text-[1.1rem] tracking-[0.1em] uppercase transition-colors cursor-pointer ${
              mode === "register"
                ? "bg-[#ff6a13] text-black font-medium"
                : "text-[#8a8a8a] hover:text-white"
            }`}
          >
            Регистрация
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-[0.75rem] font-display text-[0.95rem] md:text-[1.1rem] tracking-[0.1em] uppercase transition-colors cursor-pointer ${
              mode === "login"
                ? "bg-[#ff6a13] text-black font-medium"
                : "text-[#8a8a8a] hover:text-white"
            }`}
          >
            Войти
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-[1.5rem] flex flex-col gap-[0.95rem] text-left">
          {mode === "register" && (
            <div>
              <label className="block text-[0.8rem] md:text-[0.95rem] uppercase tracking-[0.1em] text-[#8a8a8a] mb-[0.35rem]">
                Никнейм / Имя
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Например, salam_fan"
                className="w-full rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.85rem] text-[0.95rem] md:text-[1.15rem] text-white outline-none transition-colors focus:border-[#ff6a13]"
              />
            </div>
          )}

          <div>
            <label className="block text-[0.8rem] md:text-[0.95rem] uppercase tracking-[0.1em] text-[#8a8a8a] mb-[0.35rem]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.85rem] text-[0.95rem] md:text-[1.15rem] text-white outline-none transition-colors focus:border-[#ff6a13]"
            />
          </div>

          <div>
            <label className="block text-[0.8rem] md:text-[0.95rem] uppercase tracking-[0.1em] text-[#8a8a8a] mb-[0.35rem]">
              Пароль
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 6 символов"
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.85rem] text-[0.95rem] md:text-[1.15rem] text-white outline-none transition-colors focus:border-[#ff6a13]"
            />
          </div>

          {error && (
            <p className="text-[0.85rem] md:text-[1.05rem] text-[#ff8a3d] text-center">
              {error}
            </p>
          )}

          <label className="mt-[0.25rem] flex items-start gap-[0.65rem] text-[0.8rem] md:text-[0.95rem] text-[#8a8a8a] cursor-pointer">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-[0.18rem] h-[1.05rem] w-[1.05rem] accent-[#ff6a13] cursor-pointer"
            />
            <span>
              Я соглашаюсь с правилами голосования и политикой обработки персональных данных SALAM
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-[0.5rem] w-full border border-[#ff8a3d] bg-[#ff6a13] py-[0.95rem] font-display text-[1rem] md:text-[1.25rem] tracking-[0.14em] uppercase text-black font-medium transition-all hover:bg-[#ff8a3d] disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? "ПОДОЖДИТЕ..."
              : mode === "register"
                ? "СОЗДАТЬ АККАУНТ И ГОЛОСОВАТЬ"
                : "ВОЙТИ"}
          </button>
        </form>

        {/* Modular Telegram & VK ID buttons when configured via env */}
        {(providers?.telegram || providers?.vk) && (
          <div className="mt-[1.5rem] pt-[1.25rem] radial-border-top flex flex-col gap-[0.75rem]">
            <p className="text-[0.75rem] md:text-[0.9rem] uppercase tracking-[0.14em] text-[#585858]">
              ИЛИ ЧЕРЕЗ ВНЕШНИЙ АККАУНТ
            </p>
            <div className="flex flex-col sm:flex-row gap-[0.75rem]">
              {providers.telegram && (
                <a
                  href={`https://oauth.telegram.org/auth?bot_id=${encodeURIComponent(providers.telegramBotUsername ?? "")}&origin=${encodeURIComponent(typeof window !== "undefined" ? window.location.origin : "")}&request_access=write`}
                  className="flex flex-1 items-center justify-center gap-[0.6rem] border border-[#ff6a13]/45 bg-[#140c08] py-[0.75rem] text-[0.85rem] md:text-[1rem] uppercase tracking-[0.08em] text-white hover:border-[#ff6a13]"
                >
                  <TelegramIcon className="h-[1.2rem] w-[1.2rem] text-[#ff6a13]" />
                  <span>Telegram</span>
                </a>
              )}
              {providers.vk && (
                <a
                  href={`https://id.vk.com/authorize?client_id=${encodeURIComponent(providers.vkAppId ?? "")}&response_type=token&redirect_uri=${encodeURIComponent(typeof window !== "undefined" ? window.location.origin : "")}`}
                  className="flex flex-1 items-center justify-center gap-[0.6rem] border border-[#ff6a13]/45 bg-[#140c08] py-[0.75rem] text-[0.85rem] md:text-[1rem] uppercase tracking-[0.08em] text-white hover:border-[#ff6a13]"
                >
                  <VkIcon className="h-[1.3rem] w-[1.3rem] text-[#ff6a13]" />
                  <span>VK ID</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
