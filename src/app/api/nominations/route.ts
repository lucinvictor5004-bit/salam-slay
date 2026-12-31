import { NextResponse } from "next/server";
import { getPublicNominations } from "@/lib/store";

/**
 * Public nominations endpoint.
 * STRICT RULE: Never includes vote counts, rankings, or percentages.
 */
export async function GET() {
  const nominations = await getPublicNominations();
  return NextResponse.json({ nominations });
}
