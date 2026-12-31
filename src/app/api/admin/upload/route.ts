import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { saveUploadedMedia } from "@/lib/storage";

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Файл не передан" }, { status: 400 });
    }

    const uploaded = await saveUploadedMedia(file);
    return NextResponse.json(uploaded, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Ошибка загрузки файла" },
      { status: 400 }
    );
  }
}
