import fs from "fs/promises";
import path from "path";
import { PrismaClient } from "@prisma/client";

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

interface LocalNominee {
  id: string;
  name: string;
  description: string;
  mediaType?: string;
  image: string;
  videoUrl: string | null;
  audioUrl?: string | null;
  link: string | null;
  order: number;
}

interface LocalNomination {
  id: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  isActive: boolean;
  isFeatured: boolean;
  coverImage: string | null;
  nominees: LocalNominee[];
}

interface LocalDb {
  settings: {
    votingOpen: boolean;
    votingEndsAt: string | null;
    ceremonyDateLabel: string;
    heroMediaUrl: string | null;
    heroMediaType: string;
    footerImageUrl: string | null;
    showPercentagesInCeremony: boolean;
  };
  nominations: LocalNomination[];
}

function getSupabaseConfig() {
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "salam-uploads";
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Заполните SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в .env");
  }
  return { supabaseUrl, supabaseKey, bucket };
}

async function listExistingBucketFiles(): Promise<Set<string>> {
  const { supabaseUrl, supabaseKey, bucket } = getSupabaseConfig();
  const res = await fetch(`${supabaseUrl}/storage/v1/object/list/${bucket}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supabaseKey}`,
      apikey: supabaseKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prefix: "", limit: 1000, offset: 0 }),
  });
  if (!res.ok) return new Set();
  const items = (await res.json()) as Array<{ name?: string }>;
  return new Set(items.map((i) => i.name).filter((n): n is string => Boolean(n)));
}

async function uploadOneFile(fileName: string): Promise<void> {
  const { supabaseUrl, supabaseKey, bucket } = getSupabaseConfig();
  const localPath = path.join(process.cwd(), "public", "uploads", fileName);
  const buffer = await fs.readFile(localPath);
  const ext = path.extname(fileName).toLowerCase();
  const mime = MIME_BY_EXT[ext] ?? "application/octet-stream";

  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const res = await fetch(
        `${supabaseUrl}/storage/v1/object/${bucket}/${fileName}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${supabaseKey}`,
            apikey: supabaseKey,
            "Content-Type": mime,
            "x-upsert": "true",
          },
          body: buffer,
        }
      );
      if (res.ok) {
        process.stdout.write(`  [OK] ${fileName}\n`);
        return;
      }
      const text = await res.text().catch(() => "");
      lastErr = new Error(`Upload ${fileName} failed (${res.status}): ${text}`);
      if (res.status >= 400 && res.status < 500 && res.status !== 429) throw lastErr;
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, attempt * 1500));
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function toSupabaseUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (!url.startsWith("/uploads/") && !url.startsWith("/api/uploads/")) return url;
  const { supabaseUrl, bucket } = getSupabaseConfig();
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path.basename(url)}`;
}

async function main() {
  if (!process.env.DATABASE_URL?.startsWith("postgres")) {
    throw new Error("Заполните DATABASE_URL в .env");
  }

  const raw = await fs.readFile(path.join(process.cwd(), ".local-dev-db.json"), "utf8");
  const db = JSON.parse(raw) as LocalDb;

  // Phase 1: Collect all unique local upload filenames referenced by DB
  const needed = new Set<string>();
  const addRef = (u: string | null | undefined) => {
    if (u && (u.startsWith("/uploads/") || u.startsWith("/api/uploads/"))) {
      needed.add(path.basename(u));
    }
  };
  addRef(db.settings.heroMediaUrl);
  addRef(db.settings.footerImageUrl);
  for (const nom of db.nominations) {
    addRef(nom.coverImage);
    for (const m of nom.nominees) {
      addRef(m.image);
      addRef(m.videoUrl);
      addRef(m.audioUrl);
    }
  }

  const existing = await listExistingBucketFiles();
  const toUpload = Array.from(needed).filter((f) => !existing.has(f));
  process.stdout.write(
    `1/2 Supabase Storage: всего ${needed.size} файлов, уже залито ${needed.size - toUpload.length}, осталось ${toUpload.length}...\n`
  );

  // Upload missing files with 4x concurrency
  const concurrency = 4;
  for (let i = 0; i < toUpload.length; i += concurrency) {
    const batch = toUpload.slice(i, i + concurrency);
    await Promise.all(batch.map((f) => uploadOneFile(f)));
  }

  // Phase 2: Fast batch DB write (opens fresh Prisma connection AFTER all uploads finish)
  process.stdout.write(`2/2 Записываем настройки и ${db.nominations.length} номинаций в PostgreSQL...\n`);
  const prisma = new PrismaClient({
    datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL,
  });

  try {
    await prisma.settings.upsert({
      where: { id: 1 },
      update: {
        votingOpen: db.settings.votingOpen,
        votingEndsAt: db.settings.votingEndsAt ? new Date(db.settings.votingEndsAt) : null,
        ceremonyDateLabel: db.settings.ceremonyDateLabel,
        heroMediaUrl: toSupabaseUrl(db.settings.heroMediaUrl),
        heroMediaType: db.settings.heroMediaType || "image",
        footerImageUrl: toSupabaseUrl(db.settings.footerImageUrl),
        showPercentagesInCeremony: db.settings.showPercentagesInCeremony,
      },
      create: {
        id: 1,
        votingOpen: db.settings.votingOpen,
        votingEndsAt: db.settings.votingEndsAt ? new Date(db.settings.votingEndsAt) : null,
        ceremonyDateLabel: db.settings.ceremonyDateLabel,
        heroMediaUrl: toSupabaseUrl(db.settings.heroMediaUrl),
        heroMediaType: db.settings.heroMediaType || "image",
        footerImageUrl: toSupabaseUrl(db.settings.footerImageUrl),
        showPercentagesInCeremony: db.settings.showPercentagesInCeremony,
      },
    });

    for (const nom of db.nominations) {
      const createdNom = await prisma.nomination.upsert({
        where: { slug: nom.slug },
        update: {
          title: nom.title,
          description: nom.description,
          order: nom.order,
          isActive: nom.isActive,
          isFeatured: nom.isFeatured,
          coverImage: toSupabaseUrl(nom.coverImage),
          isTest: false,
        },
        create: {
          title: nom.title,
          slug: nom.slug,
          description: nom.description,
          order: nom.order,
          isActive: nom.isActive,
          isFeatured: nom.isFeatured,
          coverImage: toSupabaseUrl(nom.coverImage),
          isTest: false,
        },
      });

      await prisma.nominee.deleteMany({ where: { nominationId: createdNom.id } });
      if (nom.nominees.length > 0) {
        await prisma.nominee.createMany({
          data: nom.nominees.map((m) => ({
            nominationId: createdNom.id,
            name: m.name,
            description: m.description,
            mediaType: m.mediaType || "person",
            image: toSupabaseUrl(m.image) ?? "",
            videoUrl: toSupabaseUrl(m.videoUrl),
            audioUrl: toSupabaseUrl(m.audioUrl),
            link: m.link,
            order: m.order,
          })),
        });
      }
      process.stdout.write(`  [DB OK] ${nom.title} (${nom.nominees.length} ном.)\n`);
    }

    process.stdout.write("ГОТОВО! Все 100% медиа и данных успешно перенесены в Supabase!\n");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  process.stderr.write(`Ошибка миграции: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
