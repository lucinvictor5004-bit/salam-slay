import { NextResponse } from "next/server";
import { getEnabledAuthProviders, getVoterSession } from "@/lib/auth";
import { getVoterVotesMap } from "@/lib/store";

export async function GET() {
  const providers = getEnabledAuthProviders();
  const session = await getVoterSession();
  if (!session) {
    return NextResponse.json({ voter: null, votes: {}, providers });
  }

  const votes = await getVoterVotesMap(session.voterId);
  return NextResponse.json({
    voter: {
      id: session.voterId,
      provider: session.provider,
      displayName: session.displayName,
    },
    votes,
    providers,
  });
}
