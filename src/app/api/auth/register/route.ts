import { NextResponse } from "next/server";
import { registerSchema } from "@/lib/validation";
import { hashPassword, setVoterSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientHashes, verifyCsrfOrigin } from "@/lib/security";
import { createEmailVoter, findVoterByEmail, VoteError } from "@/lib/store";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Недопустимый источник запроса" }, { status: 403 });
  }

  const { ipHash } = getClientHashes(request);
  const rl = checkRateLimit(`register:${ipHash}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Слишком много попыток регистрации. Попробуйте позже." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Некорректные данные" },
        { status: 400 }
      );
    }

    const existing = await findVoterByEmail(parsed.data.email);
    if (existing) {
      return NextResponse.json(
        { error: "Пользователь с таким email уже зарегистрирован" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const voter = await createEmailVoter({
      email: parsed.data.email,
      passwordHash,
      displayName: parsed.data.displayName,
    });

    await setVoterSessionCookie({
      voterId: voter.id,
      provider: "EMAIL",
      displayName: voter.displayName,
    });

    return NextResponse.json({
      voter: {
        id: voter.id,
        provider: voter.provider,
        displayName: voter.displayName,
      },
    });
  } catch (err) {
    if (err instanceof VoteError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Ошибка регистрации" }, { status: 500 });
  }
}
