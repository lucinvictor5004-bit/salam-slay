import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation";
import { setVoterSessionCookie, verifyPassword } from "@/lib/auth";
import { checkRateLimit, getClientHashes, verifyCsrfOrigin } from "@/lib/security";
import { findVoterByEmail, getVoterVotesMap } from "@/lib/store";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Недопустимый источник запроса" }, { status: 403 });
  }

  const { ipHash } = getClientHashes(request);
  const rl = checkRateLimit(`login:${ipHash}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Слишком много попыток входа. Попробуйте позже." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Некорректные данные" },
        { status: 400 }
      );
    }

    const voter = await findVoterByEmail(parsed.data.email);
    if (!voter || !voter.passwordHash) {
      return NextResponse.json({ error: "Неверный email или пароль" }, { status: 401 });
    }

    const ok = await verifyPassword(parsed.data.password, voter.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Неверный email или пароль" }, { status: 401 });
    }

    await setVoterSessionCookie({
      voterId: voter.id,
      provider: "EMAIL",
      displayName: voter.displayName,
    });

    const votes = await getVoterVotesMap(voter.id);

    return NextResponse.json({
      voter: {
        id: voter.id,
        provider: voter.provider,
        displayName: voter.displayName,
      },
      votes,
    });
  } catch {
    return NextResponse.json({ error: "Ошибка входа" }, { status: 500 });
  }
}
