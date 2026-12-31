import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
};

interface RouteParams {
  params: Promise<{ filename: string }>;
}

/**
 * Serves locally uploaded images, audio tracks, and videos dynamically in both
 * `next dev` and `next start` (production mode), including HTTP Range requests
 * for smooth audio/video scrubbing.
 */
export async function GET(request: Request, { params }: RouteParams) {
  const { filename } = await params;
  const safeName = path.basename(filename);
  if (!safeName || safeName !== filename || safeName.startsWith(".")) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const filePath = path.join(process.cwd(), "public", "uploads", safeName);
  const ext = path.extname(safeName).toLowerCase();
  const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";

  try {
    const stat = await fs.stat(filePath);
    const total = stat.size;
    const rangeHeader = request.headers.get("range");

    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
        if (start >= 0 && start <= end && end < total) {
          const handle = await fs.open(filePath, "r");
          try {
            const chunkSize = end - start + 1;
            const buf = Buffer.alloc(chunkSize);
            await handle.read(buf, 0, chunkSize, start);
            return new NextResponse(buf, {
              status: 206,
              headers: {
                "Content-Type": contentType,
                "Content-Range": `bytes ${start}-${end}/${total}`,
                "Accept-Ranges": "bytes",
                "Content-Length": String(chunkSize),
                "Cache-Control": "public, max-age=31536000, immutable",
              },
            });
          } finally {
            await handle.close();
          }
        }
      }
    }

    const fileBuf = await fs.readFile(filePath);
    return new NextResponse(fileBuf, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(total),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
