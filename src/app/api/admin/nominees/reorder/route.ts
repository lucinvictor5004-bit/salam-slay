import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { reorderNominees } from "@/lib/store";

const schema = z.object({
  nominationId: z.string().min(1),
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Некорректный порядок" }, { status: 400 });
  }

  await reorderNominees(parsed.data.nominationId, parsed.data.orderedIds);
  return NextResponse.json({ ok: true });
}
