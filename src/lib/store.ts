import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { PrismaClient } from "@prisma/client";
import { PREVIEW_NOMINATIONS, PREVIEW_SETTINGS } from "@/data/mock-award";

export interface StoredSettings {
  votingOpen: boolean;
  votingEndsAt: string | null;
  ceremonyDateLabel: string;
  heroMediaUrl: string | null;
  heroMediaType: "image" | "video";
  footerImageUrl: string | null;
  showPercentagesInCeremony: boolean;
}

export interface StoredNominee {
  id: string;
  nominationId: string;
  name: string;
  description: string;
  mediaType: "person" | "track" | "video";
  image: string;
  cutoutImage: string | null;
  walkWebmUrl: string | null;
  clapWebmUrl: string | null;
  videoUrl: string | null;
  audioUrl: string | null;
  link: string | null;
  order: number;
}

export interface StoredNomination {
  id: string;
  title: string;
  slug: string;
  description: string;
  order: number;
  isActive: boolean;
  isFeatured: boolean;
  coverImage: string | null;
  isTest: boolean;
  nominees: StoredNominee[];
}

export interface StoredVoter {
  id: string;
  provider: "EMAIL" | "TELEGRAM" | "VK";
  providerUserId: string;
  email: string | null;
  passwordHash: string | null;
  displayName: string;
  username: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface StoredVote {
  id: string;
  voterId: string;
  nominationId: string;
  nomineeId: string;
  ipHash: string;
  userAgentHash: string;
  createdAt: string;
}

interface LocalDbFile {
  settings: StoredSettings;
  nominations: StoredNomination[];
  voters: StoredVoter[];
  votes: StoredVote[];
}

export class VoteError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function isPrismaEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith("postgres"));
}

function getPrisma(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient();
  }
  return globalForPrisma.prisma;
}

function getLocalDbPath(): string {
  return (
    process.env.SALAM_LOCAL_DB_PATH ||
    path.join(process.cwd(), ".local-dev-db.json")
  );
}

function defaultLocalData(): LocalDbFile {
  return {
    settings: {
      votingOpen: PREVIEW_SETTINGS.votingOpen,
      votingEndsAt: PREVIEW_SETTINGS.votingEndsAt,
      ceremonyDateLabel: "31.12.26",
      heroMediaUrl: null,
      heroMediaType: "image",
      footerImageUrl: null,
      showPercentagesInCeremony: false,
    },
    nominations: PREVIEW_NOMINATIONS.map((n) => ({
      ...n,
      isTest: true,
      nominees: n.nominees.map((m) => ({
        ...m,
        mediaType: "person" as const,
        cutoutImage: null,
        walkWebmUrl: null,
        clapWebmUrl: null,
        videoUrl: null,
        audioUrl: null,
      })),
    })),
    voters: [],
    votes: [],
  };
}

let writeQueue: Promise<unknown> = Promise.resolve();

function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

async function readLocalDb(): Promise<LocalDbFile> {
  const dbPath = getLocalDbPath();
  try {
    const raw = await fs.readFile(dbPath, "utf8");
    return JSON.parse(raw) as LocalDbFile;
  } catch {
    const initial = defaultLocalData();
    await fs.writeFile(dbPath, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

async function writeLocalDb(data: LocalDbFile): Promise<void> {
  const dbPath = getLocalDbPath();
  await fs.writeFile(dbPath, JSON.stringify(data, null, 2), "utf8");
}

function cuid(): string {
  return `c${Date.now().toString(36)}${crypto.randomBytes(6).toString("hex")}`;
}

/* ========================= PUBLIC READS (ZERO VOTE DATA) ========================= */

export async function getPublicSettings(): Promise<StoredSettings> {
  if (isPrismaEnabled()) {
    const prisma = getPrisma();
    const row = await prisma.settings.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        votingOpen: true,
        votingEndsAt: new Date("2026-12-31T23:00:00+03:00"),
        ceremonyDateLabel: "31.12.26",
        heroMediaType: "image",
        showPercentagesInCeremony: false,
      },
    });
    return {
      votingOpen: row.votingOpen,
      votingEndsAt: row.votingEndsAt ? row.votingEndsAt.toISOString() : null,
      ceremonyDateLabel: row.ceremonyDateLabel,
      heroMediaUrl: row.heroMediaUrl,
      heroMediaType: row.heroMediaType === "video" ? "video" : "image",
      footerImageUrl: row.footerImageUrl,
      showPercentagesInCeremony: row.showPercentagesInCeremony,
    };
  }

  const db = await readLocalDb();
  return db.settings;
}

export async function getPublicNominations(): Promise<StoredNomination[]> {
  if (isPrismaEnabled()) {
    const prisma = getPrisma();
    const rows = await prisma.nomination.findMany({
      orderBy: { order: "asc" },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        order: true,
        isActive: true,
        isFeatured: true,
        coverImage: true,
        isTest: true,
        nominees: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            nominationId: true,
            name: true,
            description: true,
            mediaType: true,
            image: true,
            cutoutImage: true,
            walkWebmUrl: true,
            clapWebmUrl: true,
            videoUrl: true,
            audioUrl: true,
            link: true,
            order: true,
          },
        },
      },
    });
    return rows.map((n) => ({
      ...n,
      nominees: n.nominees.map((m) => ({
        ...m,
        mediaType:
          m.mediaType === "track" || m.mediaType === "video" ? m.mediaType : "person",
      })),
    }));
  }

  const db = await readLocalDb();
  return [...db.nominations]
    .sort((a, b) => a.order - b.order)
    .map((n) => ({
      ...n,
      nominees: [...n.nominees].sort((a, b) => a.order - b.order),
    }));
}

export async function getPublicNominationBySlug(
  slug: string
): Promise<StoredNomination | null> {
  const all = await getPublicNominations();
  return all.find((n) => n.slug === slug) ?? null;
}

/* ========================= VOTERS & VOTING ========================= */

export async function findVoterByEmail(email: string): Promise<StoredVoter | null> {
  const normalized = email.trim().toLowerCase();
  if (isPrismaEnabled()) {
    const row = await getPrisma().voter.findUnique({
      where: {
        provider_providerUserId: { provider: "EMAIL", providerUserId: normalized },
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      provider: row.provider,
      providerUserId: row.providerUserId,
      email: row.email,
      passwordHash: row.passwordHash,
      displayName: row.displayName || normalized,
      username: row.username,
      avatarUrl: row.avatarUrl,
      createdAt: row.createdAt.toISOString(),
    };
  }

  const db = await readLocalDb();
  return (
    db.voters.find(
      (v) => v.provider === "EMAIL" && v.providerUserId === normalized
    ) ?? null
  );
}

export async function createEmailVoter(input: {
  email: string;
  passwordHash: string;
  displayName: string;
}): Promise<StoredVoter> {
  const normalized = input.email.trim().toLowerCase();
  if (isPrismaEnabled()) {
    const row = await getPrisma().voter.create({
      data: {
        provider: "EMAIL",
        providerUserId: normalized,
        email: normalized,
        passwordHash: input.passwordHash,
        displayName: input.displayName,
      },
    });
    return {
      id: row.id,
      provider: row.provider,
      providerUserId: row.providerUserId,
      email: row.email,
      passwordHash: row.passwordHash,
      displayName: row.displayName || normalized,
      username: row.username,
      avatarUrl: row.avatarUrl,
      createdAt: row.createdAt.toISOString(),
    };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    if (
      db.voters.some(
        (v) => v.provider === "EMAIL" && v.providerUserId === normalized
      )
    ) {
      throw new VoteError(409, "EMAIL_EXISTS", "Пользователь с таким email уже зарегистрирован");
    }
    const voter: StoredVoter = {
      id: cuid(),
      provider: "EMAIL",
      providerUserId: normalized,
      email: normalized,
      passwordHash: input.passwordHash,
      displayName: input.displayName,
      username: null,
      avatarUrl: null,
      createdAt: new Date().toISOString(),
    };
    db.voters.push(voter);
    await writeLocalDb(db);
    return voter;
  });
}

export async function upsertOAuthVoter(input: {
  provider: "TELEGRAM" | "VK";
  providerUserId: string;
  displayName: string;
  username?: string | null;
  avatarUrl?: string | null;
}): Promise<StoredVoter> {
  if (isPrismaEnabled()) {
    const row = await getPrisma().voter.upsert({
      where: {
        provider_providerUserId: {
          provider: input.provider,
          providerUserId: input.providerUserId,
        },
      },
      update: {
        displayName: input.displayName,
        username: input.username ?? null,
        avatarUrl: input.avatarUrl ?? null,
      },
      create: {
        provider: input.provider,
        providerUserId: input.providerUserId,
        displayName: input.displayName,
        username: input.username ?? null,
        avatarUrl: input.avatarUrl ?? null,
      },
    });
    return {
      id: row.id,
      provider: row.provider,
      providerUserId: row.providerUserId,
      email: row.email,
      passwordHash: row.passwordHash,
      displayName: row.displayName || input.displayName,
      username: row.username,
      avatarUrl: row.avatarUrl,
      createdAt: row.createdAt.toISOString(),
    };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const existing = db.voters.find(
      (v) =>
        v.provider === input.provider &&
        v.providerUserId === input.providerUserId
    );
    if (existing) {
      existing.displayName = input.displayName;
      existing.username = input.username ?? null;
      existing.avatarUrl = input.avatarUrl ?? null;
      await writeLocalDb(db);
      return existing;
    }
    const created: StoredVoter = {
      id: cuid(),
      provider: input.provider,
      providerUserId: input.providerUserId,
      email: null,
      passwordHash: null,
      displayName: input.displayName,
      username: input.username ?? null,
      avatarUrl: input.avatarUrl ?? null,
      createdAt: new Date().toISOString(),
    };
    db.voters.push(created);
    await writeLocalDb(db);
    return created;
  });
}

export async function getVoterVotesMap(voterId: string): Promise<Record<string, string>> {
  if (isPrismaEnabled()) {
    const rows = await getPrisma().vote.findMany({
      where: { voterId },
      select: { nominationId: true, nomineeId: true },
    });
    const map: Record<string, string> = {};
    for (const r of rows) map[r.nominationId] = r.nomineeId;
    return map;
  }

  const db = await readLocalDb();
  const map: Record<string, string> = {};
  for (const v of db.votes) {
    if (v.voterId === voterId) map[v.nominationId] = v.nomineeId;
  }
  return map;
}

export async function castVoteTransactional(input: {
  voterId: string;
  nominationId: string;
  nomineeId: string;
  ipHash: string;
  userAgentHash: string;
}): Promise<{ nominationId: string; nomineeId: string }> {
  if (isPrismaEnabled()) {
    const prisma = getPrisma();
    try {
      return await prisma.$transaction(async (tx) => {
        const settings = await tx.settings.findUnique({ where: { id: 1 } });
        if (settings && !settings.votingOpen) {
          throw new VoteError(403, "VOTING_CLOSED", "Голосование закрыто");
        }
        if (settings?.votingEndsAt && settings.votingEndsAt.getTime() <= Date.now()) {
          throw new VoteError(403, "VOTING_ENDED", "Время голосования истекло");
        }

        const nomination = await tx.nomination.findUnique({
          where: { id: input.nominationId },
          select: { id: true, isActive: true },
        });
        if (!nomination) {
          throw new VoteError(404, "NOMINATION_NOT_FOUND", "Номинация не найдена");
        }
        if (!nomination.isActive) {
          throw new VoteError(403, "NOMINATION_CLOSED", "Голосование в этой номинации закрыто");
        }

        const nominee = await tx.nominee.findUnique({
          where: { id: input.nomineeId },
          select: { id: true, nominationId: true },
        });
        if (!nominee || nominee.nominationId !== input.nominationId) {
          throw new VoteError(400, "INVALID_NOMINEE", "Номинант не принадлежит этой номинации");
        }

        await tx.vote.create({
          data: {
            voterId: input.voterId,
            nominationId: input.nominationId,
            nomineeId: input.nomineeId,
            ipHash: input.ipHash,
            userAgentHash: input.userAgentHash,
          },
        });

        return { nominationId: input.nominationId, nomineeId: input.nomineeId };
      });
    } catch (err) {
      if (err instanceof VoteError) throw err;
      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code?: string }).code === "P2002"
      ) {
        throw new VoteError(409, "ALREADY_VOTED", "Вы уже проголосовали в этой номинации");
      }
      throw err;
    }
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    if (!db.settings.votingOpen) {
      throw new VoteError(403, "VOTING_CLOSED", "Голосование закрыто");
    }
    if (
      db.settings.votingEndsAt &&
      new Date(db.settings.votingEndsAt).getTime() <= Date.now()
    ) {
      throw new VoteError(403, "VOTING_ENDED", "Время голосования истекло");
    }

    const nomination = db.nominations.find((n) => n.id === input.nominationId);
    if (!nomination) {
      throw new VoteError(404, "NOMINATION_NOT_FOUND", "Номинация не найдена");
    }
    if (!nomination.isActive) {
      throw new VoteError(403, "NOMINATION_CLOSED", "Голосование в этой номинации закрыто");
    }

    const nominee = nomination.nominees.find((m) => m.id === input.nomineeId);
    if (!nominee) {
      throw new VoteError(400, "INVALID_NOMINEE", "Номинант не принадлежит этой номинации");
    }

    const duplicate = db.votes.some(
      (v) => v.voterId === input.voterId && v.nominationId === input.nominationId
    );
    if (duplicate) {
      throw new VoteError(409, "ALREADY_VOTED", "Вы уже проголосовали в этой номинации");
    }

    db.votes.push({
      id: cuid(),
      voterId: input.voterId,
      nominationId: input.nominationId,
      nomineeId: input.nomineeId,
      ipHash: input.ipHash,
      userAgentHash: input.userAgentHash,
      createdAt: new Date().toISOString(),
    });
    await writeLocalDb(db);
    return { nominationId: input.nominationId, nomineeId: input.nomineeId };
  });
}

/* ========================= ADMIN CRUD & ANALYTICS ========================= */

export async function updateSettings(
  patch: Partial<StoredSettings>
): Promise<StoredSettings> {
  if (isPrismaEnabled()) {
    const row = await getPrisma().settings.upsert({
      where: { id: 1 },
      update: {
        ...(patch.votingOpen !== undefined ? { votingOpen: patch.votingOpen } : {}),
        ...(patch.votingEndsAt !== undefined
          ? { votingEndsAt: patch.votingEndsAt ? new Date(patch.votingEndsAt) : null }
          : {}),
        ...(patch.ceremonyDateLabel !== undefined
          ? { ceremonyDateLabel: patch.ceremonyDateLabel }
          : {}),
        ...(patch.heroMediaUrl !== undefined ? { heroMediaUrl: patch.heroMediaUrl } : {}),
        ...(patch.heroMediaType !== undefined ? { heroMediaType: patch.heroMediaType } : {}),
        ...(patch.footerImageUrl !== undefined
          ? { footerImageUrl: patch.footerImageUrl }
          : {}),
        ...(patch.showPercentagesInCeremony !== undefined
          ? { showPercentagesInCeremony: patch.showPercentagesInCeremony }
          : {}),
      },
      create: {
        id: 1,
        votingOpen: patch.votingOpen ?? true,
        votingEndsAt: patch.votingEndsAt ? new Date(patch.votingEndsAt) : null,
        ceremonyDateLabel: patch.ceremonyDateLabel ?? "31.12.26",
        heroMediaUrl: patch.heroMediaUrl ?? null,
        heroMediaType: patch.heroMediaType ?? "image",
        footerImageUrl: patch.footerImageUrl ?? null,
        showPercentagesInCeremony: patch.showPercentagesInCeremony ?? false,
      },
    });
    return {
      votingOpen: row.votingOpen,
      votingEndsAt: row.votingEndsAt ? row.votingEndsAt.toISOString() : null,
      ceremonyDateLabel: row.ceremonyDateLabel,
      heroMediaUrl: row.heroMediaUrl,
      heroMediaType: row.heroMediaType === "video" ? "video" : "image",
      footerImageUrl: row.footerImageUrl,
      showPercentagesInCeremony: row.showPercentagesInCeremony,
    };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    db.settings = { ...db.settings, ...patch };
    await writeLocalDb(db);
    return db.settings;
  });
}

export async function createNomination(input: {
  title: string;
  slug: string;
  description: string;
  isActive: boolean;
  isFeatured: boolean;
  coverImage: string | null;
}): Promise<StoredNomination> {
  if (isPrismaEnabled()) {
    const prisma = getPrisma();
    const count = await prisma.nomination.count();
    const created = await prisma.nomination.create({
      data: { ...input, order: count + 1, isTest: false },
      include: { nominees: true },
    });
    return {
      ...created,
      nominees: created.nominees.map((m) => ({
        ...m,
        mediaType:
          m.mediaType === "track" || m.mediaType === "video" ? m.mediaType : "person",
      })),
    };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    if (db.nominations.some((n) => n.slug === input.slug)) {
      throw new VoteError(409, "SLUG_EXISTS", "Номинация с таким slug уже существует");
    }
    const created: StoredNomination = {
      id: cuid(),
      ...input,
      order: db.nominations.length + 1,
      isTest: false,
      nominees: [],
    };
    db.nominations.push(created);
    await writeLocalDb(db);
    return created;
  });
}

export async function updateNomination(
  id: string,
  patch: Partial<Omit<StoredNomination, "id" | "nominees" | "isTest">>
): Promise<StoredNomination> {
  if (isPrismaEnabled()) {
    const updated = await getPrisma().nomination.update({
      where: { id },
      data: patch,
      include: { nominees: { orderBy: { order: "asc" } } },
    });
    return {
      ...updated,
      nominees: updated.nominees.map((m) => ({
        ...m,
        mediaType:
          m.mediaType === "track" || m.mediaType === "video" ? m.mediaType : "person",
      })),
    };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const nom = db.nominations.find((n) => n.id === id);
    if (!nom) throw new VoteError(404, "NOT_FOUND", "Номинация не найдена");
    Object.assign(nom, patch);
    await writeLocalDb(db);
    return nom;
  });
}

export async function deleteNomination(id: string): Promise<void> {
  if (isPrismaEnabled()) {
    await getPrisma().nomination.delete({ where: { id } });
    return;
  }

  await withLocalLock(async () => {
    const db = await readLocalDb();
    db.nominations = db.nominations.filter((n) => n.id !== id);
    db.votes = db.votes.filter((v) => v.nominationId !== id);
    await writeLocalDb(db);
  });
}

export async function reorderNominations(orderedIds: string[]): Promise<void> {
  if (isPrismaEnabled()) {
    const prisma = getPrisma();
    await prisma.$transaction(
      orderedIds.map((id, idx) =>
        prisma.nomination.update({ where: { id }, data: { order: idx + 1 } })
      )
    );
    return;
  }

  await withLocalLock(async () => {
    const db = await readLocalDb();
    orderedIds.forEach((id, idx) => {
      const nom = db.nominations.find((n) => n.id === id);
      if (nom) nom.order = idx + 1;
    });
    await writeLocalDb(db);
  });
}

export async function createNominee(input: {
  nominationId: string;
  name: string;
  description: string;
  mediaType?: "person" | "track" | "video";
  image: string;
  cutoutImage?: string | null;
  walkWebmUrl?: string | null;
  clapWebmUrl?: string | null;
  videoUrl: string | null;
  audioUrl?: string | null;
  link: string | null;
}): Promise<StoredNominee> {
  const normalized = {
    nominationId: input.nominationId,
    name: input.name,
    description: input.description,
    mediaType: input.mediaType ?? "person",
    image: input.image,
    cutoutImage: input.cutoutImage ?? null,
    walkWebmUrl: input.walkWebmUrl ?? null,
    clapWebmUrl: input.clapWebmUrl ?? null,
    videoUrl: input.videoUrl,
    audioUrl: input.audioUrl ?? null,
    link: input.link,
  };
  if (isPrismaEnabled()) {
    const prisma = getPrisma();
    const count = await prisma.nominee.count({
      where: { nominationId: normalized.nominationId },
    });
    const row = await prisma.nominee.create({
      data: { ...normalized, order: count + 1 },
    });
    return {
      ...row,
      mediaType:
        row.mediaType === "track" || row.mediaType === "video"
          ? row.mediaType
          : "person",
    };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const nom = db.nominations.find((n) => n.id === normalized.nominationId);
    if (!nom) throw new VoteError(404, "NOT_FOUND", "Номинация не найдена");
    const created: StoredNominee = {
      id: cuid(),
      ...normalized,
      order: nom.nominees.length + 1,
    };
    nom.nominees.push(created);
    await writeLocalDb(db);
    return created;
  });
}

export async function updateNominee(
  id: string,
  patch: Partial<Omit<StoredNominee, "id" | "nominationId">>
): Promise<StoredNominee> {
  if (isPrismaEnabled()) {
    const row = await getPrisma().nominee.update({ where: { id }, data: patch });
    return {
      ...row,
      mediaType:
        row.mediaType === "track" || row.mediaType === "video"
          ? row.mediaType
          : "person",
    };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    for (const nom of db.nominations) {
      const found = nom.nominees.find((m) => m.id === id);
      if (found) {
        Object.assign(found, patch);
        await writeLocalDb(db);
        return found;
      }
    }
    throw new VoteError(404, "NOT_FOUND", "Номинант не найден");
  });
}

export async function deleteNominee(id: string): Promise<void> {
  if (isPrismaEnabled()) {
    await getPrisma().nominee.delete({ where: { id } });
    return;
  }

  await withLocalLock(async () => {
    const db = await readLocalDb();
    for (const nom of db.nominations) {
      nom.nominees = nom.nominees.filter((m) => m.id !== id);
    }
    db.votes = db.votes.filter((v) => v.nomineeId !== id);
    await writeLocalDb(db);
  });
}

export async function reorderNominees(
  nominationId: string,
  orderedIds: string[]
): Promise<void> {
  if (isPrismaEnabled()) {
    const prisma = getPrisma();
    await prisma.$transaction(
      orderedIds.map((id, idx) =>
        prisma.nominee.update({ where: { id }, data: { order: idx + 1 } })
      )
    );
    return;
  }

  await withLocalLock(async () => {
    const db = await readLocalDb();
    const nom = db.nominations.find((n) => n.id === nominationId);
    if (!nom) return;
    orderedIds.forEach((id, idx) => {
      const m = nom.nominees.find((item) => item.id === id);
      if (m) m.order = idx + 1;
    });
    await writeLocalDb(db);
  });
}

export interface AdminResultsData {
  totalVoters: number;
  totalVotes: number;
  timeline: Array<{ bucket: string; count: number }>;
  nominations: Array<{
    id: string;
    title: string;
    slug: string;
    order: number;
    isActive: boolean;
    coverImage: string | null;
    totalVotes: number;
    nominees: Array<{
      id: string;
      name: string;
      image: string;
      cutoutImage: string | null;
      walkWebmUrl: string | null;
      clapWebmUrl: string | null;
      videoUrl: string | null;
      audioUrl: string | null;
      votes: number;
      percent: number;
    }>;
  }>;
}

export async function getAdminResults(): Promise<AdminResultsData> {
  let nominations: StoredNomination[];
  let votes: Array<{ nominationId: string; nomineeId: string; createdAt: string }>;
  let totalVoters: number;

  if (isPrismaEnabled()) {
    const prisma = getPrisma();
    const [noms, voteRows, voterCount] = await Promise.all([
      getPublicNominations(),
      prisma.vote.findMany({
        select: { nominationId: true, nomineeId: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.voter.count(),
    ]);
    nominations = noms;
    votes = voteRows.map((v) => ({
      nominationId: v.nominationId,
      nomineeId: v.nomineeId,
      createdAt: v.createdAt.toISOString(),
    }));
    totalVoters = voterCount;
  } else {
    const db = await readLocalDb();
    nominations = [...db.nominations].sort((a, b) => a.order - b.order);
    votes = db.votes;
    totalVoters = db.voters.length;
  }

  const byNominee = new Map<string, number>();
  const byNomination = new Map<string, number>();
  const byHour = new Map<string, number>();

  for (const v of votes) {
    byNominee.set(v.nomineeId, (byNominee.get(v.nomineeId) ?? 0) + 1);
    byNomination.set(v.nominationId, (byNomination.get(v.nominationId) ?? 0) + 1);
    const bucket = v.createdAt.slice(0, 13) + ":00";
    byHour.set(bucket, (byHour.get(bucket) ?? 0) + 1);
  }

  const timeline = Array.from(byHour.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucket, count]) => ({ bucket, count }));

  return {
    totalVoters,
    totalVotes: votes.length,
    timeline,
    nominations: nominations.map((nom) => {
      const nomTotal = byNomination.get(nom.id) ?? 0;
      const nominees = [...nom.nominees]
        .map((m) => {
          const count = byNominee.get(m.id) ?? 0;
          return {
            id: m.id,
            name: m.name,
            image: m.image,
            cutoutImage: m.cutoutImage ?? null,
            walkWebmUrl: m.walkWebmUrl ?? null,
            clapWebmUrl: m.clapWebmUrl ?? null,
            videoUrl: m.videoUrl,
            audioUrl: m.audioUrl ?? null,
            votes: count,
            percent: nomTotal > 0 ? Number(((count / nomTotal) * 100).toFixed(2)) : 0,
          };
        })
        .sort((a, b) => b.votes - a.votes);
      return {
        id: nom.id,
        title: nom.title,
        slug: nom.slug,
        order: nom.order,
        isActive: nom.isActive,
        coverImage: nom.coverImage,
        totalVotes: nomTotal,
        nominees,
      };
    }),
  };
}

export interface SuspiciousActivityData {
  ipClusters: Array<{
    ipHash: string;
    totalVotes: number;
    uniqueVoters: number;
    lastVoteAt: string;
  }>;
  recentVotes: Array<{
    id: string;
    nominationTitle: string;
    nomineeName: string;
    ipHash: string;
    createdAt: string;
  }>;
}

export async function getSuspiciousActivity(): Promise<SuspiciousActivityData> {
  const nominations = await getPublicNominations();
  const nomMap = new Map(nominations.map((n) => [n.id, n.title]));
  const nomineeMap = new Map<string, string>();
  for (const n of nominations) {
    for (const m of n.nominees) nomineeMap.set(m.id, m.name);
  }

  let votes: StoredVote[];
  if (isPrismaEnabled()) {
    const rows = await getPrisma().vote.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    votes = rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));
  } else {
    const db = await readLocalDb();
    votes = [...db.votes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const byIp = new Map<
    string,
    { totalVotes: number; voters: Set<string>; lastVoteAt: string }
  >();

  for (const v of votes) {
    const entry = byIp.get(v.ipHash) ?? {
      totalVotes: 0,
      voters: new Set<string>(),
      lastVoteAt: v.createdAt,
    };
    entry.totalVotes += 1;
    entry.voters.add(v.voterId);
    if (v.createdAt > entry.lastVoteAt) entry.lastVoteAt = v.createdAt;
    byIp.set(v.ipHash, entry);
  }

  const ipClusters = Array.from(byIp.entries())
    .map(([ipHash, data]) => ({
      ipHash,
      totalVotes: data.totalVotes,
      uniqueVoters: data.voters.size,
      lastVoteAt: data.lastVoteAt,
    }))
    .filter((c) => c.uniqueVoters >= 2 || c.totalVotes >= 10)
    .sort((a, b) => b.uniqueVoters - a.uniqueVoters || b.totalVotes - a.totalVotes);

  const recentVotes = votes.slice(0, 60).map((v) => ({
    id: v.id,
    nominationTitle: nomMap.get(v.nominationId) ?? v.nominationId,
    nomineeName: nomineeMap.get(v.nomineeId) ?? v.nomineeId,
    ipHash: v.ipHash,
    createdAt: v.createdAt,
  }));

  return { ipClusters, recentVotes };
}

export async function revokeVoteById(id: string): Promise<void> {
  if (isPrismaEnabled()) {
    await getPrisma().vote.delete({ where: { id } }).catch(() => undefined);
    return;
  }

  await withLocalLock(async () => {
    const db = await readLocalDb();
    db.votes = db.votes.filter((v) => v.id !== id);
    await writeLocalDb(db);
  });
}

export async function revokeVotesByIpHash(ipHash: string): Promise<number> {
  if (isPrismaEnabled()) {
    const res = await getPrisma().vote.deleteMany({ where: { ipHash } });
    return res.count;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const before = db.votes.length;
    db.votes = db.votes.filter((v) => v.ipHash !== ipHash);
    await writeLocalDb(db);
    return before - db.votes.length;
  });
}
