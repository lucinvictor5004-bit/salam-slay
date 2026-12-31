import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  getSuspiciousActivity,
  revokeVoteById,
  revokeVotesByIpHash,
} from "@/lib/store";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await getSuspiciousActivity();
  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json()) as { voteId?: string; ipHash?: string };
  if (body.voteId) {
    await revokeVoteById(body.voteId);
    return NextResponse.json({ ok: true, deleted: 1 });
  }
  if (body.ipHash) {
    const deleted = await revokeVotesByIpHash(body.ipHash);
    return NextResponse.json({ ok: true, deleted });
  }

  return NextResponse.json({ error: "Укажите voteId или ipHash" }, { status: 400 });
}
