import { NextResponse } from "next/server";
import { setVoterSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientHashes, verifyCsrfOrigin } from "@/lib/security";
import { getVoterVotesMap, upsertOAuthVoter } from "@/lib/store";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Недопустимый источник запроса" }, { status: 403 });
  }

  const { ipHash } = getClientHashes(request);
  const rl = checkRateLimit(`vk-auth:${ipHash}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Слишком много попыток входа" }, { status: 429 });
  }

  const appId = process.env.NEXT_PUBLIC_VK_APP_ID;
  if (!appId) {
    return NextResponse.json({ error: "VK ID не настроен на сервере" }, { status: 503 });
  }

  try {
    const body = (await request.json()) as { accessToken?: string };
    if (!body.accessToken || typeof body.accessToken !== "string") {
      return NextResponse.json({ error: "Отсутствует токен VK ID" }, { status: 400 });
    }

    // Verify access token directly with VK ID user_info endpoint on server
    const form = new URLSearchParams({
      client_id: appId,
      access_token: body.accessToken,
    });
    const vkRes = await fetch("https://id.vk.com/oauth2/user_info", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });

    if (!vkRes.ok) {
      return NextResponse.json({ error: "Недействительный токен VK ID" }, { status: 401 });
    }

    const vkData = (await vkRes.json()) as {
      user?: {
        user_id?: string | number;
        first_name?: string;
        last_name?: string;
        avatar?: string;
      };
    };

    const userId = vkData.user?.user_id ? String(vkData.user.user_id) : "";
    if (!userId) {
      return NextResponse.json({ error: "Не удалось получить профиль VK ID" }, { status: 401 });
    }

    const displayName =
      [vkData.user?.first_name, vkData.user?.last_name].filter(Boolean).join(" ") ||
      `VK #${userId}`;

    const voter = await upsertOAuthVoter({
      provider: "VK",
      providerUserId: userId,
      displayName,
      avatarUrl: vkData.user?.avatar ?? null,
    });

    await setVoterSessionCookie({
      voterId: voter.id,
      provider: "VK",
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
    return NextResponse.json({ error: "Ошибка авторизации VK ID" }, { status: 500 });
  }
}
