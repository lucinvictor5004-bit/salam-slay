import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { nomineeUpdateSchema } from "@/lib/validation";
import { deleteNominee, updateNominee, VoteError } from "@/lib/store";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = nomineeUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Некорректные данные" },
        { status: 400 }
      );
    }
    const nominee = await updateNominee(id, parsed.data);
    return NextResponse.json({ nominee });
  } catch (err) {
    if (err instanceof VoteError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Не удалось обновить номинанта" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await deleteNominee(id);
  return NextResponse.json({ ok: true });
}
