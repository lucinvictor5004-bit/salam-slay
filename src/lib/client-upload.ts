export interface ClientUploadResult {
  url: string;
  mediaType: "image" | "video" | "audio";
}

/**
 * Uploads admin media (images, MP3 tracks, MP4/WEBM videos).
 * In production (Supabase), requests a signed URL and uploads directly from
 * the browser to Supabase Storage to bypass Vercel's 4.5 MB serverless body limit.
 */
export async function uploadAdminMedia(file: File): Promise<ClientUploadResult> {
  const signRes = await fetch("/api/admin/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contentType: file.type || "application/octet-stream",
      size: file.size,
    }),
  });

  const signData = (await signRes.json().catch(() => ({}))) as {
    mode?: "signed" | "local";
    uploadUrl?: string;
    publicUrl?: string;
    mediaType?: "image" | "video" | "audio";
    error?: string;
  };

  if (!signRes.ok) {
    throw new Error(signData.error || "Ошибка подготовки загрузки файла");
  }

  if (signData.mode === "signed" && signData.uploadUrl && signData.publicUrl) {
    const putRes = await fetch(signData.uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "x-upsert": "true",
      },
      body: file,
    });

    if (!putRes.ok) {
      throw new Error(`Ошибка прямой загрузки в Supabase Storage (${putRes.status})`);
    }

    return {
      url: signData.publicUrl,
      mediaType: signData.mediaType ?? "image",
    };
  }

  // Local dev mode fallback -> /api/admin/upload
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    mediaType?: "image" | "video" | "audio";
    error?: string;
  };

  if (!res.ok || !data.url) {
    throw new Error(data.error || "Ошибка загрузки файла");
  }

  return {
    url: data.url,
    mediaType: data.mediaType ?? "image",
  };
}
