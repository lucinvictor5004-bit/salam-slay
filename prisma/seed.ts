import { PrismaClient } from "@prisma/client";
import { PREVIEW_NOMINATIONS } from "../src/data/mock-award";

const prisma = new PrismaClient();

async function main() {
  await prisma.settings.upsert({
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

  for (const nom of PREVIEW_NOMINATIONS) {
    const created = await prisma.nomination.upsert({
      where: { slug: nom.slug },
      update: {},
      create: {
        title: nom.title,
        slug: nom.slug,
        description: nom.description,
        order: nom.order,
        isActive: nom.isActive,
        isFeatured: nom.isFeatured,
        coverImage: nom.coverImage,
        isTest: true,
      },
    });

    const existingCount = await prisma.nominee.count({
      where: { nominationId: created.id },
    });

    if (existingCount === 0) {
      await prisma.nominee.createMany({
        data: nom.nominees.map((m) => ({
          nominationId: created.id,
          name: m.name,
          description: m.description,
          image: m.image,
          link: m.link,
          order: m.order,
        })),
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    process.stderr.write(`${String(err)}\n`);
    await prisma.$disconnect();
    process.exit(1);
  });
