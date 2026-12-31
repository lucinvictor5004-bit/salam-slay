import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { createNominee, getPublicNominations, VoteError } from "@/lib/store";

const createMultiNomineeSchema = z.object({
  nominationId: z.string().min(1).optional(),
  nominationIds: z.array(z.string().min(1)).optional(),
  name: z.string().trim().min(1, "Введите имя или название").max(120),
  description: z.string().max(500).optional().default(""),
  mediaType: z.enum(["person", "track", "video"]).optional().default("person"),
  image: z.string().max(500).optional().default(""),
  cutoutImage: z.string().max(500).nullable().optional().default(null),
  walkWebmUrl: z.string().max(500).nullable().optional().default(null),
  clapWebmUrl: z.string().max(500).nullable().optional().default(null),
  videoUrl: z.string().max(500).nullable().optional().default(null),
  audioUrl: z.string().max(500).nullable().optional().default(null),
  link: z.string().max(500).nullable().optional().default(null),
});

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const nominations = await getPublicNominations();
  const nominees = nominations.flatMap((nom) =>
    nom.nominees.map((m) => ({
      ...m,
      nominationTitle: nom.title,
    }))
  );
  return NextResponse.json({ nominees });
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body: unknown = await request.json();
    const parsed = createMultiNomineeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Некорректные данные" },
        { status: 400 }
      );
    }

    const targetIds = Array.from(
      new Set([
        ...(parsed.data.nominationIds ?? []),
        ...(parsed.data.nominationId ? [parsed.data.nominationId] : []),
      ])
    );

    if (targetIds.length === 0) {
      return NextResponse.json(
        { error: "Выберите хотя бы одну номинацию для номинанта" },
        { status: 400 }
      );
    }

    const created = [];
    for (const nominationId of targetIds) {
      const nominee = await createNominee({
        nominationId,
        name: parsed.data.name,
        description: parsed.data.description,
        mediaType: parsed.data.mediaType,
        image: parsed.data.image,
        cutoutImage: parsed.data.cutoutImage,
        walkWebmUrl: parsed.data.walkWebmUrl,
        clapWebmUrl: parsed.data.clapWebmUrl,
        videoUrl: parsed.data.videoUrl,
        audioUrl: parsed.data.audioUrl,
        link: parsed.data.link,
      });
      created.push(nominee);
    }

    return NextResponse.json(
      { nominee: created[0], nominees: created },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof VoteError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Не удалось добавить номинанта" }, { status: 500 });
  }
}
