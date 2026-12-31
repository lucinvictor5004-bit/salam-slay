"use client";

import React, { useState } from "react";
import type { StoredNomination, StoredNominee } from "@/lib/store";
import { uploadAdminMedia } from "@/lib/client-upload";
import { removePhotoBackgroundToPng } from "@/lib/bg-remove";
import { NomineePortrait } from "@/components/ui/NomineePortrait";

function slugify(input: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
    с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch",
    ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  return (
    input
      .toLowerCase()
      .split("")
      .map((ch) => map[ch] ?? ch)
      .join("")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `nom-${Date.now()}`
  );
}

export function NominationsManager({
  initialNominations,
}: {
  initialNominations: StoredNomination[];
}) {
  const [tab, setTab] = useState<"nominations" | "nominees">("nominations");
  const [nominations, setNominations] = useState(initialNominations);
  const [dragNomId, setDragNomId] = useState<string | null>(null);
  const [dragNomineeId, setDragNomineeId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  // Tab 1: New nomination form
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCover, setNewCover] = useState("");
  const [newFeatured, setNewFeatured] = useState(false);

  // Tab 2: New nominee / track / video form
  const [mMediaType, setMMediaType] = useState<"person" | "track" | "video">("person");
  const [mName, setMName] = useState("");
  const [mDesc, setMDesc] = useState("");
  const [mLink, setMLink] = useState("");
  const [mImage, setMImage] = useState("");
  const [mCutout, setMCutout] = useState("");
  const [mWalkWebm, setMWalkWebm] = useState("");
  const [mClapWebm, setMClapWebm] = useState("");
  const [mVideo, setMVideo] = useState("");
  const [mAudio, setMAudio] = useState("");
  const [mSelectedNomIds, setMSelectedNomIds] = useState<string[]>(
    initialNominations[0] ? [initialNominations[0].id] : []
  );
  const [filterNomId, setFilterNomId] = useState<string>("all");

  const reload = async () => {
    const res = await fetch("/api/admin/nominations");
    if (res.ok) {
      const data = (await res.json()) as { nominations: StoredNomination[] };
      setNominations(data.nominations);
    }
  };

  const uploadMedia = async (
    file: File,
    key: string
  ): Promise<{ url: string; mediaType: "image" | "video" | "audio" } | null> => {
    setUploading(key);
    setStatusMsg(null);
    try {
      return await uploadAdminMedia(file);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Ошибка загрузки файла");
      return null;
    } finally {
      setUploading(null);
    }
  };

  const handleCreateNomination = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const slug = newSlug.trim() || slugify(newTitle);
    const res = await fetch("/api/admin/nominations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle.trim(),
        slug,
        description: newDesc.trim(),
        isActive: true,
        isFeatured: newFeatured,
        coverImage: newCover.trim() || null,
      }),
    });
    const data = (await res.json()) as { nomination?: StoredNomination; error?: string };
    if (!res.ok || !data.nomination) {
      setStatusMsg(data.error || "Не удалось создать номинацию");
      return;
    }
    setNewTitle("");
    setNewSlug("");
    setNewDesc("");
    setNewCover("");
    setNewFeatured(false);
    await reload();
    setStatusMsg(`Номинация «${data.nomination.title}» создана`);
  };

  const handlePatchNomination = async (
    id: string,
    patch: Partial<StoredNomination>
  ) => {
    const res = await fetch(`/api/admin/nominations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await reload();
      setStatusMsg("Номинация обновлена");
    }
  };

  const handleDeleteNomination = async (id: string) => {
    if (!window.confirm("Удалить номинацию и всех её номинантов?")) return;
    await fetch(`/api/admin/nominations/${id}`, { method: "DELETE" });
    await reload();
    setStatusMsg("Номинация удалена");
  };

  const handleDropNomination = async (targetId: string) => {
    if (!dragNomId || dragNomId === targetId) return;
    const list = [...nominations];
    const fromIdx = list.findIndex((n) => n.id === dragNomId);
    const toIdx = list.findIndex((n) => n.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    if (!moved) return;
    list.splice(toIdx, 0, moved);
    setNominations(list);
    setDragNomId(null);

    await fetch("/api/admin/nominations/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: list.map((n) => n.id) }),
    });
    setStatusMsg("Порядок номинаций обновлён");
  };

  const toggleTargetNomination = (nomId: string) => {
    setMSelectedNomIds((prev) =>
      prev.includes(nomId) ? prev.filter((id) => id !== nomId) : [...prev, nomId]
    );
  };

  const handleCreateNominee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mSelectedNomIds.length === 0) {
      setStatusMsg("Выберите хотя бы одну номинацию для этого номинанта");
      return;
    }
    setStatusMsg(null);
    const res = await fetch("/api/admin/nominees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nominationIds: mSelectedNomIds,
        mediaType: mMediaType,
        name: mName.trim(),
        description: mDesc.trim(),
        image: mImage.trim(),
        cutoutImage: mCutout.trim() || null,
        walkWebmUrl: mWalkWebm.trim() || null,
        clapWebmUrl: mClapWebm.trim() || null,
        videoUrl: mVideo.trim() || null,
        audioUrl: mAudio.trim() || null,
        link: mLink.trim() || null,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusMsg(data.error || "Не удалось добавить номинанта");
      return;
    }
    const addedName = mName.trim();
    const count = mSelectedNomIds.length;
    setMName("");
    setMDesc("");
    setMLink("");
    setMImage("");
    setMCutout("");
    setMWalkWebm("");
    setMClapWebm("");
    setMVideo("");
    setMAudio("");
    await reload();
    setStatusMsg(
      `Номинант «${addedName}» добавлен (${count} ${count === 1 ? "номинация" : "номинаций"})`
    );
  };

  const handlePatchNominee = async (id: string, patch: Partial<StoredNominee>) => {
    await fetch(`/api/admin/nominees/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    await reload();
    setStatusMsg("Карточка номинанта обновлена");
  };

  const handleDeleteNominee = async (id: string) => {
    if (!window.confirm("Удалить номинанта?")) return;
    await fetch(`/api/admin/nominees/${id}`, { method: "DELETE" });
    await reload();
    setStatusMsg("Номинант удалён");
  };

  const handleDropNominee = async (nominationId: string, targetId: string) => {
    if (!dragNomineeId || dragNomineeId === targetId) return;
    const nom = nominations.find((n) => n.id === nominationId);
    if (!nom) return;
    const list = [...nom.nominees];
    const fromIdx = list.findIndex((m) => m.id === dragNomineeId);
    const toIdx = list.findIndex((m) => m.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    if (!moved) return;
    list.splice(toIdx, 0, moved);
    setDragNomineeId(null);

    await fetch("/api/admin/nominees/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nominationId,
        orderedIds: list.map((m) => m.id),
      }),
    });
    await reload();
    setStatusMsg("Порядок номинантов обновлён");
  };

  const allNominees = nominations.flatMap((nom) =>
    nom.nominees.map((m) => ({
      ...m,
      nominationTitle: nom.title,
    }))
  );

  const visibleNominees =
    filterNomId === "all"
      ? allNominees
      : allNominees.filter((m) => m.nominationId === filterNomId);

  return (
    <div className="space-y-[2rem]">
      <div className="flex flex-wrap items-center justify-between gap-[1rem]">
        <div>
          <h1 className="heading-gradient text-[2rem] md:text-[3rem] tracking-[0.08em]">
            УПРАВЛЕНИЕ НОМИНАЦИЯМИ И ПОРТРЕТАМИ
          </h1>
          <p className="mt-[0.35rem] text-[0.95rem] md:text-[1.15rem] text-[#8a8a8a]">
            Отдельно управляйте списком номинаций и отдельно создавайте номинантов с красивыми портретами и видео.
          </p>
        </div>

        {statusMsg && (
          <span className="border border-[#ff6a13]/60 bg-[#140c08] px-[1.2rem] py-[0.55rem] text-[0.95rem] text-[#ff8a3d]">
            {statusMsg}
          </span>
        )}
      </div>

      {/* Clear 2-tab switcher */}
      <div className="inline-grid grid-cols-2 border border-[#ff6a13]/45 bg-[#0c0806]">
        <button
          type="button"
          onClick={() => setTab("nominations")}
          className={`px-[1.75rem] py-[0.9rem] font-display text-[1rem] md:text-[1.2rem] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
            tab === "nominations"
              ? "bg-[#ff6a13] text-black font-medium"
              : "text-[#8a8a8a] hover:text-white"
          }`}
        >
          1. Номинации ({nominations.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("nominees")}
          className={`px-[1.75rem] py-[0.9rem] font-display text-[1rem] md:text-[1.2rem] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
            tab === "nominees"
              ? "bg-[#ff6a13] text-black font-medium"
              : "text-[#8a8a8a] hover:text-white"
          }`}
        >
          2. Номинанты / Треки / Видео ({allNominees.length})
        </button>
      </div>

      {/* ==================== TAB 1: NOMINATIONS ==================== */}
      {tab === "nominations" && (
        <div className="grid grid-cols-1 lg:grid-cols-[36rem_1fr] gap-[2rem] items-start">
          <form
            onSubmit={handleCreateNomination}
            className="salam-modal-panel p-[1.75rem] space-y-[1rem]"
          >
            <h2 className="font-display text-[1.45rem] uppercase text-white">
              Создать номинацию
            </h2>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (!newSlug) setNewSlug(slugify(e.target.value));
              }}
              placeholder="Название (напр. SALAM KING)"
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.8rem] text-[1rem] text-white outline-none focus:border-[#ff6a13]"
            />
            <input
              type="text"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              placeholder="URL slug (напр. salam-king)"
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.8rem] text-[0.95rem] text-white outline-none focus:border-[#ff6a13]"
            />
            <textarea
              rows={3}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Описание критериев номинации"
              className="w-full rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.8rem] text-[0.95rem] text-white outline-none focus:border-[#ff6a13]"
            />

            {/* Nomination emblem / artwork upload with live preview */}
            <div className="space-y-[0.65rem]">
              <div className="flex items-center gap-[0.55rem]">
                <input
                  type="text"
                  value={newCover}
                  onChange={(e) => setNewCover(e.target.value)}
                  placeholder="Картинка / эмблема номинации →"
                  className="flex-1 min-w-0 rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[0.9rem] py-[0.7rem] text-[0.9rem] text-white outline-none focus:border-[#ff6a13]"
                />
                <label className="shrink-0 bg-[#ff6a13] px-[0.9rem] py-[0.7rem] text-[0.85rem] uppercase text-black font-medium hover:bg-[#ff8a3d] cursor-pointer">
                  {uploading === "new-nom-cover" ? "..." : "Загрузить"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const up = await uploadMedia(f, "new-nom-cover");
                      if (up) setNewCover(up.url);
                    }}
                  />
                </label>
              </div>
              {newCover && (
                <div className="flex items-center gap-[0.85rem] border border-[#ff6a13]/25 bg-black p-[0.75rem]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={newCover}
                    alt="Эмблема номинации"
                    className="h-[4.5rem] w-[4.5rem] object-contain mix-blend-lighten"
                  />
                  <span className="text-[0.8rem] text-[#8a8a8a]">
                    Превью эмблемы на чёрном фоне
                  </span>
                </div>
              )}
            </div>
            <label className="flex items-center gap-[0.65rem] text-[0.95rem] text-[#8a8a8a] cursor-pointer">
              <input
                type="checkbox"
                checked={newFeatured}
                onChange={(e) => setNewFeatured(e.target.checked)}
                className="h-[1.1rem] w-[1.1rem] accent-[#ff6a13]"
              />
              <span>Показывать в главной сетке (2+3)</span>
            </label>
            <button
              type="submit"
              className="w-full bg-[#ff6a13] py-[0.85rem] font-display text-[1.05rem] uppercase tracking-[0.12em] text-black font-medium hover:bg-[#ff8a3d] cursor-pointer"
            >
              + Создать номинацию
            </button>
          </form>

          <div className="salam-modal-panel p-[1.5rem] space-y-[0.85rem]">
            <p className="text-[0.9rem] text-[#8a8a8a]">
              Перетаскивайте номинации мышью, чтобы задать порядок на сайте и в режиме церемонии.
            </p>
            {nominations.map((nom, idx) => (
              <div
                key={nom.id}
                draggable
                onDragStart={() => setDragNomId(nom.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => void handleDropNomination(nom.id)}
                className="flex flex-wrap items-center justify-between gap-[1rem] border border-[#ff6a13]/25 bg-[#0c0806] p-[1.1rem]"
              >
                <div className="flex items-center gap-[1rem] min-w-0">
                  <span className="text-[#585858] text-[1.2rem] select-none cursor-grab">
                    ⋮⋮
                  </span>
                  {nom.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={nom.coverImage}
                      alt={nom.title}
                      className="h-[3.5rem] w-[3.5rem] shrink-0 object-contain bg-black border border-[#ff6a13]/30 p-[0.2rem]"
                    />
                  ) : (
                    <div className="h-[3.5rem] w-[3.5rem] shrink-0 border border-[#ff6a13]/20 bg-black flex items-center justify-center text-[0.65rem] text-[#585858]">
                      ИКОНКА
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-display text-[1.35rem] uppercase text-white truncate">
                      {idx + 1}. {nom.title}
                    </p>
                    <p className="text-[0.85rem] text-[#8a8a8a]">
                      /{nom.slug} · {nom.nominees.length} номинантов
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-[0.85rem]">
                  <label className="flex items-center gap-[0.4rem] text-[0.85rem] text-[#e6e6e6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={nom.isActive}
                      onChange={(e) =>
                        void handlePatchNomination(nom.id, {
                          isActive: e.target.checked,
                        })
                      }
                      className="accent-[#ff6a13]"
                    />
                    <span>Открыта</span>
                  </label>

                  <label className="flex items-center gap-[0.4rem] text-[0.85rem] text-[#e6e6e6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={nom.isFeatured}
                      onChange={(e) =>
                        void handlePatchNomination(nom.id, {
                          isFeatured: e.target.checked,
                        })
                      }
                      className="accent-[#ff6a13]"
                    />
                    <span>Главная</span>
                  </label>

                  <label className="border border-[#ff6a13]/45 px-[0.75rem] py-[0.35rem] text-[0.85rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                    {uploading === `cover-${nom.id}` ? "..." : "Обложка"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const up = await uploadMedia(f, `cover-${nom.id}`);
                        if (up) await handlePatchNomination(nom.id, { coverImage: up.url });
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setFilterNomId(nom.id);
                      setMSelectedNomIds([nom.id]);
                      setTab("nominees");
                    }}
                    className="border border-white/20 px-[0.75rem] py-[0.35rem] text-[0.85rem] uppercase text-white hover:border-[#ff6a13] cursor-pointer"
                  >
                    Номинанты →
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDeleteNomination(nom.id)}
                    className="border border-red-500/45 px-[0.75rem] py-[0.35rem] text-[0.85rem] uppercase text-red-400 hover:bg-red-500/15 cursor-pointer"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: NOMINEES WITH LIVE PORTRAITS ==================== */}
      {tab === "nominees" && (
        <div className="space-y-[2.25rem]">
          {/* Dedicated Nominee Creator with Live SLAY-style Portrait Preview */}
          <form
            onSubmit={handleCreateNominee}
            className="salam-modal-panel grid grid-cols-1 lg:grid-cols-[24rem_1fr] gap-[2.5rem] p-[2rem] items-center"
          >
            {/* Live Portrait / Video / Track Preview */}
            <div className="flex flex-col items-center text-center border border-[#ff6a13]/25 bg-black p-[1.5rem]">
              <p className="text-[0.8rem] uppercase tracking-[0.16em] text-[#ff8a3d] mb-[0.75rem]">
                ПРЕВЬЮ НА САЙТЕ ({mMediaType === "track" ? "ТРЕК" : mMediaType === "video" ? "ВИДЕО" : "УЧАСТНИК"})
              </p>
              {mVideo ? (
                <video
                  src={mVideo}
                  poster={mImage || undefined}
                  controls
                  className="h-[14rem] w-full object-cover border border-[#ff6a13]/40"
                />
              ) : (
                <NomineePortrait
                  src={mImage || null}
                  alt={mName || "Новый номинант"}
                  size="modal"
                  isVoted={Boolean(mImage)}
                />
              )}
              <p className="mt-[0.9rem] font-display text-[1.35rem] uppercase tracking-[0.08em] text-white">
                {mName || (mMediaType === "track" ? "НАЗВАНИЕ ТРЕКА" : mMediaType === "video" ? "НАЗВАНИЕ ВИДЕО" : "ИМЯ НОМИНАНТА")}
              </p>
              <p className="mt-[0.25rem] text-[0.85rem] text-[#8a8a8a]">
                {mDesc || (mMediaType === "track" ? "Исполнитель / подпись" : "Подпись / описание")}
              </p>
              {mAudio && (
                <audio controls src={mAudio} className="mt-[0.75rem] h-[2.2rem] w-full" />
              )}
            </div>

            {/* Nominee / Track / Video Fields + Multi-Nomination Picker */}
            <div className="space-y-[1.1rem]">
              <div className="flex flex-wrap items-center justify-between gap-[0.75rem]">
                <h2 className="font-display text-[1.55rem] uppercase text-white">
                  Добавить в номинацию
                </h2>
                <div className="inline-grid grid-cols-3 border border-[#ff6a13]/40 bg-[#0c0806]">
                  {(
                    [
                      { id: "person", label: "Участник" },
                      { id: "track", label: "Трек (MP3)" },
                      { id: "video", label: "Видео / Клип" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMMediaType(opt.id)}
                      className={`px-[0.9rem] py-[0.45rem] text-[0.85rem] uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                        mMediaType === opt.id
                          ? "bg-[#ff6a13] text-black font-medium"
                          : "text-[#8a8a8a] hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-[1rem]">
                <input
                  type="text"
                  required
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  placeholder={
                    mMediaType === "track"
                      ? "Название трека (напр. Артист — Трек)"
                      : mMediaType === "video"
                        ? "Название видео / момента"
                        : "Имя / Никнейм номинанта"
                  }
                  className="rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.8rem] text-[1rem] text-white outline-none focus:border-[#ff6a13]"
                />
                <input
                  type="text"
                  value={mDesc}
                  onChange={(e) => setMDesc(e.target.value)}
                  placeholder="Краткая подпись / автор / заслуга"
                  className="rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.8rem] text-[1rem] text-white outline-none focus:border-[#ff6a13]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-[0.9rem]">
                <div className="flex items-center gap-[0.5rem]">
                  <input
                    type="text"
                    value={mImage}
                    onChange={(e) => setMImage(e.target.value)}
                    placeholder="Фото / обложка →"
                    className="flex-1 min-w-0 rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[0.8rem] py-[0.75rem] text-[0.9rem] text-white outline-none focus:border-[#ff6a13]"
                  />
                  <label className="shrink-0 bg-[#ff6a13] px-[0.85rem] py-[0.75rem] text-[0.8rem] uppercase text-black font-medium hover:bg-[#ff8a3d] cursor-pointer">
                    {uploading === "new-photo" ? "..." : "Фото"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const up = await uploadMedia(f, "new-photo");
                        if (up) setMImage(up.url);
                      }}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-[0.5rem]">
                  <input
                    type="text"
                    value={mAudio}
                    onChange={(e) => setMAudio(e.target.value)}
                    placeholder="Трек MP3/WAV →"
                    className="flex-1 min-w-0 rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[0.8rem] py-[0.75rem] text-[0.9rem] text-white outline-none focus:border-[#ff6a13]"
                  />
                  <label className="shrink-0 border border-[#ff6a13]/65 bg-[#140c08] px-[0.85rem] py-[0.75rem] text-[0.8rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                    {uploading === "new-audio" ? "..." : "Трек"}
                    <input
                      type="file"
                      accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac,.mp3,.wav,.ogg,.m4a"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const up = await uploadMedia(f, "new-audio");
                        if (up) {
                          setMAudio(up.url);
                          setMMediaType("track");
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-[0.5rem]">
                  <input
                    type="text"
                    value={mVideo}
                    onChange={(e) => setMVideo(e.target.value)}
                    placeholder="Видео MP4/WEBM →"
                    className="flex-1 min-w-0 rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[0.8rem] py-[0.75rem] text-[0.9rem] text-white outline-none focus:border-[#ff6a13]"
                  />
                  <label className="shrink-0 border border-[#ff6a13]/65 bg-[#140c08] px-[0.85rem] py-[0.75rem] text-[0.8rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                    {uploading === "new-video" ? "..." : "Видео"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const up = await uploadMedia(f, "new-video");
                        if (up) {
                          setMVideo(up.url);
                          setMMediaType("video");
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <input
                type="url"
                value={mLink}
                onChange={(e) => setMLink(e.target.value)}
                placeholder="Ссылка на канал / соцсеть (https://...)"
                className="w-full rounded-[0.25rem] border border-[#ff6a13]/35 bg-[#140c08] px-[1rem] py-[0.8rem] text-[0.95rem] text-white outline-none focus:border-[#ff6a13]"
              />

              {/* 3D Ceremony Runway Assets: Cutout PNG (AI bg-removal) + Pro WEBM (walk.webm / clap.webm) */}
              <div className="border border-[#ff6a13]/25 bg-[#0c0806] p-[0.9rem] space-y-[0.7rem]">
                <p className="text-[0.8rem] uppercase tracking-[0.12em] text-[#ff8a3d]">
                  Для 3D-подиума церемонии (/admin/show) — опционально
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-[0.75rem]">
                  <div className="flex items-center gap-[0.45rem]">
                    <input
                      type="text"
                      value={mCutout}
                      onChange={(e) => setMCutout(e.target.value)}
                      placeholder="PNG в полный рост →"
                      className="flex-1 min-w-0 rounded-[0.25rem] border border-[#ff6a13]/30 bg-[#140c08] px-[0.7rem] py-[0.55rem] text-[0.85rem] text-white outline-none"
                    />
                    <label className="shrink-0 border border-[#ff6a13]/65 bg-[#140c08] px-[0.7rem] py-[0.55rem] text-[0.75rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                      {uploading === "new-cutout" ? "Вырезаю..." : "Вырезать фон"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setUploading("new-cutout");
                          setStatusMsg("Удаляем фон фото в браузере...");
                          try {
                            const pngFile = await removePhotoBackgroundToPng(f);
                            const up = await uploadAdminMedia(pngFile);
                            setMCutout(up.url);
                            setStatusMsg("Вырезанный PNG загружен!");
                          } catch (err) {
                            setStatusMsg(err instanceof Error ? err.message : "Ошибка вырезки фона");
                          } finally {
                            setUploading(null);
                          }
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-[0.45rem]">
                    <input
                      type="text"
                      value={mWalkWebm}
                      onChange={(e) => setMWalkWebm(e.target.value)}
                      placeholder="Pro: walk.webm →"
                      className="flex-1 min-w-0 rounded-[0.25rem] border border-[#ff6a13]/30 bg-[#140c08] px-[0.7rem] py-[0.55rem] text-[0.85rem] text-white outline-none"
                    />
                    <label className="shrink-0 border border-[#ff6a13]/50 bg-[#140c08] px-[0.7rem] py-[0.55rem] text-[0.75rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                      {uploading === "new-walk" ? "..." : "Walk"}
                      <input
                        type="file"
                        accept="video/webm"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const up = await uploadMedia(f, "new-walk");
                          if (up) setMWalkWebm(up.url);
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-[0.45rem]">
                    <input
                      type="text"
                      value={mClapWebm}
                      onChange={(e) => setMClapWebm(e.target.value)}
                      placeholder="Pro: clap.webm →"
                      className="flex-1 min-w-0 rounded-[0.25rem] border border-[#ff6a13]/30 bg-[#140c08] px-[0.7rem] py-[0.55rem] text-[0.85rem] text-white outline-none"
                    />
                    <label className="shrink-0 border border-[#ff6a13]/50 bg-[#140c08] px-[0.7rem] py-[0.55rem] text-[0.75rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                      {uploading === "new-clap" ? "..." : "Clap"}
                      <input
                        type="file"
                        accept="video/webm"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const up = await uploadMedia(f, "new-clap");
                          if (up) setMClapWebm(up.url);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Multi-nomination assignment checkboxes */}
              <div>
                <p className="text-[0.85rem] uppercase tracking-[0.1em] text-[#8a8a8a] mb-[0.55rem]">
                  В какие номинации добавить этого участника:
                </p>
                <div className="flex flex-wrap gap-[0.55rem]">
                  {nominations.map((nom) => {
                    const checked = mSelectedNomIds.includes(nom.id);
                    return (
                      <button
                        key={nom.id}
                        type="button"
                        onClick={() => toggleTargetNomination(nom.id)}
                        className={`border px-[0.9rem] py-[0.45rem] text-[0.85rem] uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                          checked
                            ? "border-[#ff8a3d] bg-[#ff6a13]/25 text-white"
                            : "border-[#ff6a13]/25 bg-[#0c0806] text-[#8a8a8a] hover:text-white"
                        }`}
                      >
                        {checked ? "✓ " : "+ "}
                        {nom.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="bg-[#ff6a13] px-[2rem] py-[0.9rem] font-display text-[1.05rem] uppercase tracking-[0.14em] text-black font-medium hover:bg-[#ff8a3d] cursor-pointer"
              >
                + Сохранить номинанта
              </button>
            </div>
          </form>

          {/* Filter bar + Visual Portrait Gallery */}
          <div className="space-y-[1.25rem]">
            <div className="flex flex-wrap items-center justify-between gap-[1rem]">
              <div className="flex flex-wrap items-center gap-[0.55rem]">
                <button
                  type="button"
                  onClick={() => setFilterNomId("all")}
                  className={`border px-[0.9rem] py-[0.45rem] text-[0.85rem] uppercase cursor-pointer ${
                    filterNomId === "all"
                      ? "border-[#ff6a13] bg-[#ff6a13] text-black font-medium"
                      : "border-[#ff6a13]/30 text-[#8a8a8a] hover:text-white"
                  }`}
                >
                  Все ({allNominees.length})
                </button>
                {nominations.map((nom) => (
                  <button
                    key={nom.id}
                    type="button"
                    onClick={() => setFilterNomId(nom.id)}
                    className={`border px-[0.9rem] py-[0.45rem] text-[0.85rem] uppercase cursor-pointer ${
                      filterNomId === nom.id
                        ? "border-[#ff6a13] bg-[#ff6a13] text-black font-medium"
                        : "border-[#ff6a13]/30 text-[#8a8a8a] hover:text-white"
                    }`}
                  >
                    {nom.title} ({nom.nominees.length})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[1.5rem]">
              {visibleNominees.map((m) => (
                <article
                  key={m.id}
                  draggable={filterNomId !== "all"}
                  onDragStart={() => setDragNomineeId(m.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => void handleDropNominee(m.nominationId, m.id)}
                  className="salam-modal-panel flex flex-col items-center p-[1.5rem] text-center"
                >
                  <span className="text-[0.75rem] uppercase tracking-[0.14em] text-[#ff8a3d] mb-[0.5rem]">
                    {m.nominationTitle}
                  </span>

                  <NomineePortrait
                    src={m.image || null}
                    alt={m.name}
                    size="modal"
                  />

                  <h3 className="mt-[0.85rem] font-display text-[1.3rem] uppercase text-white">
                    {m.name}
                  </h3>
                  <p className="mt-[0.2rem] text-[0.85rem] text-[#8a8a8a] line-clamp-2">
                    {m.description || "Без подписи"}
                  </p>
                  {m.videoUrl && (
                    <span className="mt-[0.35rem] text-[0.75rem] uppercase text-[#ff6a13]">
                      Видео прикреплено
                    </span>
                  )}
                  {m.audioUrl && (
                    <audio controls src={m.audioUrl} className="mt-[0.55rem] h-[2rem] w-full" />
                  )}

                  <div className="mt-[1rem] flex flex-wrap items-center justify-center gap-[0.5rem]">
                    <label className="border border-[#ff6a13]/50 px-[0.7rem] py-[0.35rem] text-[0.8rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                      {uploading === `img-${m.id}` ? "..." : "Фото"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const up = await uploadMedia(f, `img-${m.id}`);
                          if (up) await handlePatchNominee(m.id, { image: up.url });
                        }}
                      />
                    </label>
                    <label className="border border-[#ff6a13]/50 px-[0.7rem] py-[0.35rem] text-[0.8rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                      {uploading === `aud-${m.id}` ? "..." : "Трек"}
                      <input
                        type="file"
                        accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac,.mp3,.wav,.ogg,.m4a"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const up = await uploadMedia(f, `aud-${m.id}`);
                          if (up)
                            await handlePatchNominee(m.id, {
                              audioUrl: up.url,
                              mediaType: "track",
                            });
                        }}
                      />
                    </label>
                    <label className="border border-[#ff6a13]/50 px-[0.7rem] py-[0.35rem] text-[0.8rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                      {uploading === `vid-${m.id}` ? "..." : "Видео"}
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const up = await uploadMedia(f, `vid-${m.id}`);
                          if (up) await handlePatchNominee(m.id, { videoUrl: up.url });
                        }}
                      />
                    </label>
                    <label className="border border-[#ff6a13]/50 px-[0.7rem] py-[0.35rem] text-[0.8rem] uppercase text-[#ff8a3d] hover:bg-[#ff6a13] hover:text-black cursor-pointer">
                      {uploading === `cut-${m.id}` ? "Вырезаю..." : m.cutoutImage ? "PNG ✓" : "Вырезка PNG"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setUploading(`cut-${m.id}`);
                          setStatusMsg("Удаляем фон фото в браузере...");
                          try {
                            const pngFile = await removePhotoBackgroundToPng(f);
                            const up = await uploadAdminMedia(pngFile);
                            await handlePatchNominee(m.id, { cutoutImage: up.url });
                          } catch (err) {
                            setStatusMsg(err instanceof Error ? err.message : "Ошибка вырезки");
                          } finally {
                            setUploading(null);
                          }
                        }}
                      />
                    </label>
                    <label className="border border-[#ff6a13]/40 px-[0.65rem] py-[0.35rem] text-[0.75rem] uppercase text-[#8a8a8a] hover:border-[#ff6a13] hover:text-white cursor-pointer">
                      {uploading === `walk-${m.id}` ? "..." : m.walkWebmUrl ? "Walk ✓" : "Walk"}
                      <input
                        type="file"
                        accept="video/webm"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const up = await uploadMedia(f, `walk-${m.id}`);
                          if (up) await handlePatchNominee(m.id, { walkWebmUrl: up.url });
                        }}
                      />
                    </label>
                    <label className="border border-[#ff6a13]/40 px-[0.65rem] py-[0.35rem] text-[0.75rem] uppercase text-[#8a8a8a] hover:border-[#ff6a13] hover:text-white cursor-pointer">
                      {uploading === `clap-${m.id}` ? "..." : m.clapWebmUrl ? "Clap ✓" : "Clap"}
                      <input
                        type="file"
                        accept="video/webm"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const up = await uploadMedia(f, `clap-${m.id}`);
                          if (up) await handlePatchNominee(m.id, { clapWebmUrl: up.url });
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNominee(m.id)}
                      className="border border-red-500/45 px-[0.7rem] py-[0.35rem] text-[0.8rem] uppercase text-red-400 hover:bg-red-500/15 cursor-pointer"
                    >
                      Удалить
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
