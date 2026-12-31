import { NextResponse } from "next/server";
import { getVoterSession } from "@/lib/auth";
import { checkRateLimit, getClientHashes, verifyCsrfOrigin } from "@/lib/security";
import { voteSchema } from "@/lib/validation";
import { castVoteTransactional, VoteError } from "@/lib/store";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Недопустимый источник запроса" }, { status: 403 });
  }

  const session = await getVoterSession();
  if (!session) {
    return NextResponse.json(
      { error: "Необходимо войти для голосования" },
      { status: 401 }
    );
  }

  const { ipHash, userAgentHash } = getClientHashes(request);
  const rl = checkRateLimit(`vote:${session.voterId}:${ipHash}`, 30, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Слишком частые запросы. Подождите немного." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = voteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Некорректные данные голоса" }, { status: 400 });
    }

    const result = await castVoteTransactional({
      voterId: session.voterId,
      nominationId: parsed.data.nominationId,
      nomineeId: parsed.data.nomineeId,
      ipHash,
      userAgentHash,
    });

    // Public response returns ONLY confirmation for this user — never totals/counts
    return NextResponse.json({ ok: true, vote: result }, { status: 201 });
  } catch (err) {
    if (err instanceof VoteError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json({ error: "Не удалось сохранить голос" }, { status: 500 });
  }
}
