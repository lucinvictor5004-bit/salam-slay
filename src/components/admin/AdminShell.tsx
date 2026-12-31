"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SalamLogo } from "@/components/brand/SalamLogo";

const ADMIN_NAV = [
  { href: "/admin", label: "Результаты" },
  { href: "/admin/nominations", label: "Номинации и медиа" },
  { href: "/admin/suspicious", label: "Антифрод" },
  { href: "/admin/settings", label: "Настройки и фоны" },
  { href: "/admin/show", label: "Режим церемонии" },
];

export function AdminShell({
  username,
  children,
}: {
  username: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="radial-border-bottom sticky top-0 z-40 bg-black/95 backdrop-blur-xs px-[1.5rem] py-[1rem]">
        <div className="mx-auto flex max-w-[116rem] flex-wrap items-center justify-between gap-[1.25rem]">
          <div className="flex items-center gap-[1.5rem]">
            <Link href="/admin" className="flex items-center gap-[0.8rem]">
              <SalamLogo variant="modal" />
              <span className="font-display text-[1.1rem] tracking-[0.16em] uppercase text-[#ff8a3d]">
                ADMIN
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-[0.5rem] md:gap-[1.25rem]">
              {ADMIN_NAV.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-[0.75rem] py-[0.4rem] text-[0.95rem] md:text-[1.1rem] tracking-[0.06em] uppercase transition-colors ${
                      active
                        ? "border-b-2 border-[#ff6a13] text-white"
                        : "text-[#8a8a8a] hover:text-[#ff8a3d]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-[1.25rem] text-[0.95rem] md:text-[1.05rem]">
            <Link
              href="/"
              target="_blank"
              className="uppercase tracking-[0.08em] text-[#8a8a8a] hover:text-[#ff6a13]"
            >
              Открыть сайт ↗
            </Link>
            <span className="text-[#585858]">{username}</span>
            <button
              type="button"
              onClick={() => void logout()}
              className="border border-[#ff6a13]/45 px-[0.9rem] py-[0.35rem] uppercase tracking-[0.08em] text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black transition-colors cursor-pointer"
            >
              Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[116rem] px-[1.5rem] py-[2.5rem]">{children}</main>
    </div>
  );
}
