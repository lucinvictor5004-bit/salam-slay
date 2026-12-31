import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { reorderSchema } from "@/lib/validation";
import { reorderNominations } from "@/lib/store";

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json();
  const parsed = reorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректный порядок" }, { status: 400 });
  }

  await reorderNominations(parsed.data.orderedIds);
  return NextResponse.json({ ok: true });
}
