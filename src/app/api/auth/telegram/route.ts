import { NextResponse } from "next/server";
import {
  setVoterSessionCookie,
  verifyTelegramAuthPayload,
} from "@/lib/auth";
import { checkRateLimit, getClientHashes, verifyCsrfOrigin } from "@/lib/security";
import { getVoterVotesMap, upsertOAuthVoter } from "@/lib/store";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Недопустимый источник запроса" }, { status: 403 });
  }

  const { ipHash } = getClientHashes(request);
  const rl = checkRateLimit(`tg-auth:${ipHash}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Слишком много попыток входа" }, { status: 429 });
  }

  try {
    const payload = (await request.json()) as Record<string, string | number | undefined>;
    if (!verifyTelegramAuthPayload(payload)) {
      return NextResponse.json(
        { error: "Недействительная подпись Telegram Login" },
        { status: 401 }
      );
    }

    const tgId = String(payload.id ?? "");
    const username = typeof payload.username === "string" ? payload.username : null;
    const firstName = typeof payload.first_name === "string" ? payload.first_name : "";
    const displayName = username ? `@${username}` : firstName || `TG #${tgId}`;

    const voter = await upsertOAuthVoter({
      provider: "TELEGRAM",
      providerUserId: tgId,
      displayName,
      username,
      avatarUrl: typeof payload.photo_url === "string" ? payload.photo_url : null,
    });

    await setVoterSessionCookie({
      voterId: voter.id,
      provider: "TELEGRAM",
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
    return NextResponse.json({ error: "Ошибка авторизации Telegram" }, { status: 500 });
  }
}
