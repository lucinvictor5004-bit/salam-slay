import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { settingsUpdateSchema } from "@/lib/validation";
import { getPublicSettings, updateSettings } from "@/lib/store";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await getPublicSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body: unknown = await request.json();
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Некорректные настройки" },
        { status: 400 }
      );
    }

    const settings = await updateSettings(parsed.data);
    return NextResponse.json({ settings });
  } catch {
    return NextResponse.json({ error: "Не удалось сохранить настройки" }, { status: 500 });
  }
}
