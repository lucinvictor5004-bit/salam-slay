import fs from "fs/promises";
import os from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
  }),
}));
import {
  castVoteTransactional,
  createEmailVoter,
  getAdminResults,
  getPublicNominations,
  updateSettings,
  VoteError,
} from "@/lib/store";
import { hashPassword } from "@/lib/auth";
import { GET as getAdminResultsRoute } from "@/app/api/admin/results/route";

let tmpDbFile = "";

describe("SALAM voting & security guarantees", () => {
  beforeAll(() => {
    delete process.env.DATABASE_URL;
    tmpDbFile = path.join(os.tmpdir(), `salam-test-${Date.now()}.json`);
    process.env.SALAM_LOCAL_DB_PATH = tmpDbFile;
  });

  afterAll(async () => {
    await fs.unlink(tmpDbFile).catch(() => undefined);
  });

  it("rejects duplicate vote by the same voter in the same nomination (409)", async () => {
    const nominations = await getPublicNominations();
    const nom = nominations[0]!;
    const nomineeA = nom.nominees[0]!;
    const nomineeB = nom.nominees[1]!;

    const voter = await createEmailVoter({
      email: "dup-test@example.com",
      passwordHash: await hashPassword("secret123"),
      displayName: "Tester",
    });

    await castVoteTransactional({
      voterId: voter.id,
      nominationId: nom.id,
      nomineeId: nomineeA.id,
      ipHash: "hash-ip-1",
      userAgentHash: "hash-ua-1",
    });

    await expect(
      castVoteTransactional({
        voterId: voter.id,
        nominationId: nom.id,
        nomineeId: nomineeB.id,
        ipHash: "hash-ip-1",
        userAgentHash: "hash-ua-1",
      })
    ).rejects.toMatchObject({ status: 409, code: "ALREADY_VOTED" });
  });

  it("never leaks vote counts or percentages in public nominations data", async () => {
    const publicNoms = await getPublicNominations();
    const serialized = JSON.stringify(publicNoms);
    expect(serialized).not.toContain('"votes"');
    expect(serialized).not.toContain('"percent"');
    expect(serialized).not.toContain('"_count"');

    // Verify admin results exist separately
    const adminResults = await getAdminResults();
    expect(adminResults.totalVotes).toBeGreaterThanOrEqual(1);
  });

  it("rejects unauthorized requests to /api/admin/results with 401", async () => {
    const res = await getAdminResultsRoute();
    expect(res.status).toBe(401);
  });

  it("rejects votes when global voting is closed (403)", async () => {
    const nominations = await getPublicNominations();
    const nom = nominations[1]!;
    const nominee = nom.nominees[0]!;

    const voter = await createEmailVoter({
      email: "closed-test@example.com",
      passwordHash: await hashPassword("secret123"),
      displayName: "ClosedTester",
    });

    await updateSettings({ votingOpen: false });

    try {
      await expect(
        castVoteTransactional({
          voterId: voter.id,
          nominationId: nom.id,
          nomineeId: nominee.id,
          ipHash: "hash-ip-2",
          userAgentHash: "hash-ua-2",
        })
      ).rejects.toBeInstanceOf(VoteError);

      await expect(
        castVoteTransactional({
          voterId: voter.id,
          nominationId: nom.id,
          nomineeId: nominee.id,
          ipHash: "hash-ip-2",
          userAgentHash: "hash-ua-2",
        })
      ).rejects.toMatchObject({ status: 403, code: "VOTING_CLOSED" });
    } finally {
      await updateSettings({ votingOpen: true });
    }
  });
});
