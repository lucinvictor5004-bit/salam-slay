import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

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

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_VIDEO_BYTES = 80 * 1024 * 1024; // 80 MB

export interface UploadResult {
  url: string;
  mediaType: "image" | "video" | "audio";
  size: number;
}

export async function saveUploadedMedia(file: File): Promise<UploadResult> {
  const mime = file.type.toLowerCase();
  const isImage = ALLOWED_IMAGE_TYPES.has(mime);
  const isVideo = ALLOWED_VIDEO_TYPES.has(mime);
  const isAudio = ALLOWED_AUDIO_TYPES.has(mime);

  if (!isImage && !isVideo && !isAudio) {
    throw new Error(
      "Неподдерживаемый формат. Разрешены фото (JPG/PNG/WEBP/GIF), видео (MP4/WEBM) и треки (MP3/WAV/OGG/M4A)."
    );
  }

  const maxBytes = isVideo
    ? MAX_VIDEO_BYTES
    : isAudio
      ? MAX_AUDIO_BYTES
      : MAX_IMAGE_BYTES;

  if (file.size > maxBytes) {
    throw new Error(
      isVideo
        ? "Видео превышает лимит 80 МБ."
        : isAudio
          ? "Аудио трек превышает лимит 25 МБ."
          : "Изображение превышает лимит 10 МБ."
    );
  }

  const ext = EXT_BY_MIME[mime] ?? ".bin";
  const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedType: "image" | "video" | "audio" = isVideo
    ? "video"
    : isAudio
      ? "audio"
      : "image";

  const driver = process.env.STORAGE_DRIVER || "local";
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "salam-uploads";

  if (driver === "s3" && supabaseUrl && supabaseKey) {
    const uploadEndpoint = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${bucket}/${fileName}`;
    const res = await fetch(uploadEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        apikey: supabaseKey,
        "Content-Type": mime,
        "x-upsert": "true",
      },
      body: buffer,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Ошибка загрузки в Supabase Storage (${res.status}): ${detail}`);
    }

    return {
      url: `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${fileName}`,
      mediaType: detectedType,
      size: file.size,
    };
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, fileName), buffer);

  return {
    url: `/api/uploads/${fileName}`,
    mediaType: detectedType,
    size: file.size,
  };
}
