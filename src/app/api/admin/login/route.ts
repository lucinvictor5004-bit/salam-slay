import { NextResponse } from "next/server";
import { adminLoginSchema } from "@/lib/validation";
import { setAdminSessionCookie, verifyAdminCredentials } from "@/lib/auth";
import { checkRateLimit, getClientHashes, verifyCsrfOrigin } from "@/lib/security";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Недопустимый источник запроса" }, { status: 403 });
  }

  const { ipHash } = getClientHashes(request);
  const rl = checkRateLimit(`admin-login:${ipHash}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Слишком много попыток входа. Попробуйте через 15 минут." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Введите логин и пароль" }, { status: 400 });
    }

    const valid = await verifyAdminCredentials(
      parsed.data.username,
      parsed.data.password
    );
    if (!valid) {
      return NextResponse.json({ error: "Неверный логин или пароль" }, { status: 401 });
    }

    await setAdminSessionCookie(parsed.data.username);
    return NextResponse.json({ ok: true, username: parsed.data.username });
  } catch {
    return NextResponse.json({ error: "Ошибка авторизации" }, { status: 500 });
  }
}
