import { NextResponse } from "next/server";
import { getPublicSettings } from "@/lib/store";

export async function GET() {
  const settings = await getPublicSettings();
  return NextResponse.json({
    votingOpen: settings.votingOpen,
    votingEndsAt: settings.votingEndsAt,
    ceremonyDateLabel: settings.ceremonyDateLabel,
    heroMediaUrl: settings.heroMediaUrl,
    heroMediaType: settings.heroMediaType,
    footerImageUrl: settings.footerImageUrl,
  });
}
