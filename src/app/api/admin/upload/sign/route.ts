import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);
const ALLOWED_AUDIO_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
]);

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "audio/mpeg": ".mp3",
  "audio/mp3": ".mp3",
  "audio/wav": ".wav",
  "audio/x-wav": ".wav",
  "audio/ogg": ".ogg",
  "audio/mp4": ".m4a",
  "audio/x-m4a": ".m4a",
  "audio/aac": ".aac",
};

const signSchema = z.object({
  contentType: z.string().min(1),
  size: z.number().int().positive(),
});

/**
 * Generates a short-lived Supabase Storage signed upload URL so large videos/tracks
 * upload directly from the browser to Supabase, bypassing Vercel's 4.5 MB body limit.
 */
export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body: unknown = await request.json();
    const parsed = signSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Некорректные параметры файла" }, { status: 400 });
    }

    const mime = parsed.data.contentType.toLowerCase();
    const isImage = ALLOWED_IMAGE_TYPES.has(mime);
    const isVideo = ALLOWED_VIDEO_TYPES.has(mime);
    const isAudio = ALLOWED_AUDIO_TYPES.has(mime);

    if (!isImage && !isVideo && !isAudio) {
      return NextResponse.json(
        {
          error:
            "Неподдерживаемый формат. Разрешены фото (JPG/PNG/WEBP/GIF), видео (MP4/WEBM) и треки (MP3/WAV/OGG/M4A).",
        },
        { status: 400 }
      );
    }

    const maxBytes = isVideo ? 50 * 1024 * 1024 : isAudio ? 25 * 1024 * 1024 : 10 * 1024 * 1024;
    if (parsed.data.size > maxBytes) {
      return NextResponse.json(
        {
          error: isVideo
            ? "Видео превышает лимит 50 МБ (лимит Supabase Free). Сожмите видео перед загрузкой."
            : isAudio
              ? "Аудио трек превышает лимит 25 МБ."
              : "Изображение превышает лимит 10 МБ.",
        },
        { status: 400 }
      );
    }

    const mediaType: "image" | "video" | "audio" = isVideo
      ? "video"
      : isAudio
        ? "audio"
        : "image";

    const driver = process.env.STORAGE_DRIVER || "local";
    const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "salam-uploads";

    if (driver !== "s3" || !supabaseUrl || !supabaseKey) {
      return NextResponse.json({ mode: "local", mediaType });
    }

    const ext = EXT_BY_MIME[mime] ?? ".bin";
    const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

    const signRes = await fetch(
      `${supabaseUrl}/storage/v1/object/upload/sign/${bucket}/${fileName}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          apikey: supabaseKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      }
    );

    if (!signRes.ok) {
      const detail = await signRes.text().catch(() => "");
      return NextResponse.json(
        { error: `Не удалось получить ссылку загрузки Supabase (${signRes.status}): ${detail}` },
        { status: 500 }
      );
    }

    const signData = (await signRes.json()) as { url?: string };
    if (!signData.url) {
      return NextResponse.json({ error: "Пустой ответ от Supabase Storage" }, { status: 500 });
    }

    const uploadUrl = signData.url.startsWith("http")
      ? signData.url
      : `${supabaseUrl}/storage/v1${signData.url.startsWith("/") ? "" : "/"}${signData.url}`;

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}/${fileName}`;

    return NextResponse.json({
      mode: "signed",
      uploadUrl,
      publicUrl,
      mediaType,
    });
  } catch {
    return NextResponse.json({ error: "Ошибка подготовки загрузки" }, { status: 500 });
  }
}
