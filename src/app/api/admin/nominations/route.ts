import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { nominationCreateSchema } from "@/lib/validation";
import { createNomination, getPublicNominations, VoteError } from "@/lib/store";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const nominations = await getPublicNominations();
  return NextResponse.json({ nominations });
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body: unknown = await request.json();
    const parsed = nominationCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Некорректные данные" },
        { status: 400 }
      );
    }

    const nomination = await createNomination(parsed.data);
    return NextResponse.json({ nomination }, { status: 201 });
  } catch (err) {
    if (err instanceof VoteError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Не удалось создать номинацию" }, { status: 500 });
  }
}
